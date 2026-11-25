import { useState } from "react";
import { Link } from "react-router-dom";
import { analizarMuro, MURO_CURSO, type Muro } from "../../engine/muros";
import { AREA_VARILLA } from "../../engine/tipos";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import CampoNumero from "../../components/CampoNumero";

const Num = CampoNumero;
const VARILLAS = Object.keys(AREA_VARILLA).map(Number).filter((v) => v <= 5);

export default function SimuladorMuro() {
  const [m, setM] = useState<Muro>(MURO_CURSO);
  const set = (c: Partial<Muro>) => setM({ ...m, ...c });
  const r = analizarMuro(m);
  const sano = analizarMuro({ ...m, cangrejera: 0 });
  const esCurso = JSON.stringify(m) === JSON.stringify(MURO_CURSO);

  // dibujo: elevación del muro y esfuerzos en la base
  const W = 560, x0 = 60, ancho = 420, esc = ancho / m.L;
  const yTop = 30, alto = 150, yBase = yTop + alto;
  const smax = Math.max(Math.abs(r.sMax), Math.abs(r.sMin), r.limite, 1);
  const k = 90 / smax; // px por kg/cm²
  const yCero = yBase + 105;
  const xs = (x: number) => x0 + x * esc;
  const der = r.extremo === "derecha";
  // zonas desde el extremo comprimido de la sección útil
  const zona = (largo: number) => (der ? { x: xs(r.fin - largo), w: largo * esc } : { x: xs(r.inicio), w: largo * esc });
  const zBorde = zona(r.zonaExcede), zCont = zona(r.zonaContinua);
  const cangX = m.ladoCangrejera === "derecha" ? xs(m.L - m.cangrejera) : xs(0);
  const enlaceDia1 = `/dia/1?h=refuerzo&marco=especial&b=${Math.round(m.t * 100)}&h=${Math.max(30, Math.round(r.zonaExcede * 100))}&fc=${m.fc}&lu=${Math.round(m.hLibre * 100)}`;

  return (
    <div className="simulador">
      <div className="panel-controles">
        <button className={`btn-sec ${esCurso ? "activo" : ""}`} aria-pressed={esCurso} onClick={() => setM(MURO_CURSO)}>Caso del curso</button>
        <h3>Muro</h3>
        <Num etiqueta="Largo lw" valor={m.L} min={1} max={8} paso={0.1} unidad="m" onCambio={(v) => set({ L: v, cangrejera: Math.min(m.cangrejera, v / 3) })} />
        <Num etiqueta="Espesor" valor={Math.round(m.t * 100)} min={8} max={40} paso={1} unidad="cm" onCambio={(v) => set({ t: v / 100 })} />
        <Num etiqueta="Altura libre del piso hu" valor={m.hLibre} min={2.2} max={5} paso={0.1} unidad="m" onCambio={(v) => set({ hLibre: v, hw: Math.max(m.hw, v) })} />
        <Num etiqueta="Altura total del muro hw" valor={m.hw} min={m.hLibre} max={40} paso={0.1} unidad="m" onCambio={(v) => set({ hw: v })} />
        <Num etiqueta="f'c" valor={m.fc} min={175} max={420} paso={5} unidad="kg/cm²" onCambio={(v) => set({ fc: v })} />
        <Num etiqueta="fy" valor={m.fy} min={2800} max={5000} paso={100} unidad="kg/cm²" onCambio={(v) => set({ fy: v })} />
        <h3>Cargas mayoradas en la base</h3>
        <Num etiqueta="Carga axial P" valor={m.P} min={0} max={200} paso={1} unidad="t" onCambio={(v) => set({ P: v })} />
        <Num etiqueta="Momento por sismo M (+ comprime a la derecha)" valor={m.M} min={-300} max={300} paso={1} unidad="t·m" onCambio={(v) => set({ M: v })} />
        <Num etiqueta="Cortante Vu" valor={m.Vu} min={0} max={200} paso={1} unidad="t" onCambio={(v) => set({ Vu: v })} />
        <Num etiqueta="Eje neutro c (del calculista)" valor={Math.round((m.c ?? 0) * 100)} min={0} max={Math.round(m.L * 100)} paso={5} unidad="cm" onCambio={(v) => set({ c: v > 0 ? v / 100 : undefined })} />
        <h3>Malla del alma</h3>
        <label className="campo">
          <span>Varilla y capas</span>
          <select value={m.mallaVarilla} onChange={(e) => set({ mallaVarilla: Number(e.target.value) })}>
            {VARILLAS.map((v) => <option key={v} value={v}>No. {v}</option>)}
          </select>
          <select value={m.mallaCapas} onChange={(e) => set({ mallaCapas: Number(e.target.value) as 1 | 2 })}>
            <option value={1}>1 capa</option>
            <option value={2}>2 capas</option>
          </select>
        </label>
        <Num etiqueta="Separación de la malla" valor={m.mallaSep} min={5} max={60} paso={2.5} unidad="cm" onCambio={(v) => set({ mallaSep: v })} />
        <h3>Defecto en obra</h3>
        <Num etiqueta="Cangrejera en un extremo" valor={Math.round(m.cangrejera * 100)} min={0} max={Math.round((m.L / 3) * 100)} paso={1} unidad="cm" onCambio={(v) => set({ cangrejera: v / 100 })} />
        <label className="campo">
          <span>Lado de la cangrejera</span>
          <select value={m.ladoCangrejera} onChange={(e) => set({ ladoCangrejera: e.target.value as Muro["ladoCangrejera"] })}>
            <option value="derecha">Derecha</option>
            <option value="izquierda">Izquierda</option>
          </select>
        </label>
      </div>

      <div className="panel-resultados">
        <p className="aviso">
          Requisitos de <b>muros estructurales especiales de ACI 318-19 (18.10)</b>. ACI no tiene la categoría «ductilidad limitada»: si el proyecto usa otra norma (por ejemplo AGIES o E.060), manda la del proyecto.
        </p>
        <svg viewBox={`0 0 ${W} 330`} className="dibujo-muro" role="img" aria-label={`Esfuerzo en la base del muro: ${r.sMax.toFixed(1)} kg/cm² en el extremo ${r.extremo} contra un límite de ${r.limite.toFixed(0)}`}>
          <rect x={x0} y={yTop} width={ancho} height={alto} fill="#8A9BA8" />
          {[1, 2, 3].map((i) => <line key={i} x1={x0} x2={x0 + ancho} y1={yTop + (alto * i) / 4} y2={yTop + (alto * i) / 4} stroke="#fff" strokeDasharray="5 4" />)}
          {r.zonaContinua > 0 && <rect x={zCont.x} y={yTop} width={zCont.w} height={alto} fill="#2E3A46" opacity={0.35}><title>Hasta donde σ &gt; 0.15 f'c</title></rect>}
          {r.requiereBorde && <rect x={zBorde.x} y={yTop} width={zBorde.w} height={alto} fill="#2E3A46" opacity={0.85}><title>σ &gt; 0.2 f'c</title></rect>}
          {r.requiereBorde && <text x={zBorde.x + zBorde.w / 2} y={yTop - 6} textAnchor="middle" className="txt-cota">{Math.round(r.zonaExcede * 100)} cm</text>}
          {m.cangrejera > 0 && (
            <g>
              <rect x={cangX} y={yBase - 46} width={m.cangrejera * esc} height={46} fill="#5B6B7A" />
              {Array.from({ length: Math.max(4, Math.round((m.cangrejera * esc) / 6)) }, (_, i) => (
                <circle key={i} cx={cangX + 4 + ((i * 7.3) % Math.max(6, m.cangrejera * esc - 8))} cy={yBase - 8 - ((i * 11) % 36)} r={3} fill="#222326" />
              ))}
              <text x={cangX + (m.cangrejera * esc) / 2} y={yBase - 52} textAnchor="middle" className="txt-cang">cangrejera</text>
            </g>
          )}
          <line x1={x0 - 30} x2={x0 + ancho + 30} y1={yBase} y2={yBase} stroke="#2E3A46" strokeWidth={4} />
          {/* flecha del sismo hacia el extremo que comprime */}
          {der ? <path d={`M${x0 - 46} ${yTop + 20} h34`} stroke="#C0392B" strokeWidth={6} markerEnd="url(#fs)" /> : <path d={`M${x0 + ancho + 46} ${yTop + 20} h-34`} stroke="#C0392B" strokeWidth={6} markerEnd="url(#fs)" />}
          <text x={der ? x0 - 48 : x0 + ancho + 14} y={yTop + 42} className="txt-sismo">Sismo</text>
          {/* esfuerzos */}
          <line x1={x0 - 20} x2={x0 + ancho + 20} y1={yCero} y2={yCero} stroke="#8A9BA8" />
          {r.puntos.slice(0, -1).map((p, i) => {
            const q = r.puntos[i + 1], s = (p.s + q.s) / 2, h = s * k;
            const color = s > r.limite ? "#C0392B" : s >= 0 ? "#E8730C" : "#2E8B57";
            return <rect key={i} x={xs(p.x)} width={(q.x - p.x) * esc - 0.5} y={h >= 0 ? yCero - h : yCero} height={Math.abs(h)} fill={color} />;
          })}
          <line x1={x0 - 20} x2={x0 + ancho + 20} y1={yCero - r.limite * k} y2={yCero - r.limite * k} stroke="#C0392B" strokeWidth={2} strokeDasharray="8 5" />
          <text x={x0 - 22} y={yCero - r.limite * k + 4} textAnchor="end" className="txt-lim">0.2 f'c</text>
          <line x1={x0 - 20} x2={x0 + ancho + 20} y1={yCero - r.limiteFin * k} y2={yCero - r.limiteFin * k} stroke="#5B6B7A" strokeWidth={1.5} strokeDasharray="3 4" />
          <text x={x0 - 22} y={yCero - r.limiteFin * k + 4} textAnchor="end" className="txt-lim">0.15 f'c</text>
          <text x={der ? xs(r.fin) + 6 : xs(r.inicio) - 6} y={yCero - r.sMax * k - 4} textAnchor={der ? "start" : "end"} className="txt-smax">{r.sMax.toFixed(1)}</text>
          <text x={der ? xs(r.inicio) - 6 : xs(r.fin) + 6} y={r.sMin >= 0 ? yCero - r.sMin * k - 4 : yCero - r.sMin * k + 14} textAnchor={der ? "end" : "start"} className="txt-smin">{r.sMin.toFixed(1)}</text>
          <text x={x0 + ancho / 2} y={yBase + 16} textAnchor="middle" className="txt-cota">lw = {m.L.toFixed(1)} m</text>
          <text x={x0 + ancho / 2} y={324} textAnchor="middle" className="txt-eje">Esfuerzo vertical en la base (kg/cm²): arriba compresión, abajo tensión</text>
          <defs><marker id="fs" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto"><path d="M0 0 L4 2 L0 4 Z" fill="#C0392B" /></marker></defs>
        </svg>
        <EtiquetaCalculo info={r.ref} />
        {m.cangrejera > 0 && <EtiquetaCalculo info={r.refCangrejera} />}

        <div className="datos">
          <div className={`dato ${r.requiereBorde ? "mal" : ""}`}><b>{r.sMax.toFixed(1)} kg/cm²</b><span>en la esquina más comprimida ({r.extremo}): {Math.round(r.relacion * 100)} % de 0.2 f'c = {r.limite.toFixed(0)}</span></div>
          <div className={`dato ${r.requiereBorde ? "mal" : ""}`}><b>{r.requiereBorde ? `${Math.round(r.zonaExcede * 100)} cm` : "No requiere"}</b><span>{r.requiereBorde ? `pasan 0.2 f'c; el borde puede terminar donde σ < 0.15 f'c (${Math.round(r.zonaContinua * 100)} cm). En ambos extremos: el sismo va y viene.` : "elemento de borde especial con este método"}</span></div>
          <div className={`dato ${r.espesorOk ? "" : "mal"}`}><b>{(r.espesorMinimoBorde * 100).toFixed(1)} cm</b><span>espesor mínimo de un borde especial (hu ÷ 16); el muro tiene {Math.round(m.t * 100)} cm{r.espesorOk ? "" : ": hay que ensanchar el extremo"}</span></div>
          <div className={`dato ${r.esbeltez > 20 ? "didactico" : ""}`}><b>{r.esbeltez.toFixed(0)}</b><span>veces más alto que grueso: {r.esbeltez > 20 ? "muy esbelto, riesgo de pandeo fuera del plano" : "esbeltez moderada"}</span></div>
        </div>
        {m.cangrejera > 0 && (
          <p className="aviso-cang">Sin la cangrejera la esquina llegaría a {sano.sMax.toFixed(1)} kg/cm². Con ella {r.sMax >= sano.sMax ? "sube" : "queda"} en {r.sMax.toFixed(1)} ({r.sMax >= sano.sMax ? "+" : "−"}{Math.abs(Math.round((r.sMax / sano.sMax - 1) * 100))} %){m.ladoCangrejera !== r.extremo ? ": hoy está del lado traccionado, pero con el sismo en sentido contrario ese extremo se comprime" : ""}. El concreto alrededor de una cangrejera también es más débil.</p>
        )}

        <h3>Requisitos del muro</h3>
        <ul className="lista-requisitos compacta">
          {r.requisitos.map((q) => {
            const estado = q.cumple === null ? "pendiente" : q.cumple ? "cumple" : "no-cumple";
            return (
              <li key={q.id} className={estado}>
                <span className="icono" aria-hidden>{q.cumple === null ? "…" : q.cumple ? "✓" : "✗"}</span>
                <div><p>{q.texto}</p><p className="detalle">{q.detalle}</p></div>
                <span className="articulo">ACI 318-19 · {q.articulo}</span>
              </li>
            );
          })}
        </ul>
        {r.requiereBorde && (
          <Link className="boton btn-sec" to={enlaceDia1}>Revisar el confinamiento del borde como columna especial (Día 1, 18.10.6.4 → 18.7.5)</Link>
        )}
        <p className="nota">Revisión por esfuerzos con la sección bruta (ACI permite también el método por desplazamientos de 18.10.6.2; lo elige el calculista). φ = 0.75 en cortante. Valores del ejemplo ilustrativos.</p>
      </div>
    </div>
  );
}
