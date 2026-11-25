import { useState } from "react";
import { analizarZapata, SUELOS_ZAPATA, type Zapata } from "../../engine/cimentacion";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import CampoNumero from "../../components/CampoNumero";

const CASO: Zapata = { B: 2.2, L: 2.2, P: 80, M: 12, descentramiento: 0, Df: 0, ...SUELOS_ZAPATA.firme };

const Num = CampoNumero;

const f1 = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : "∞");

export default function SimuladorZapata() {
  const [z, setZ] = useState<Zapata>(CASO);
  const set = (c: Partial<Zapata>) => setZ({ ...z, ...c });
  const r = analizarZapata(z);
  const comparacion = (["firme", "relleno"] as const).map((k) => ({ k, s: SUELOS_ZAPATA[k], r: analizarZapata({ ...z, ...SUELOS_ZAPATA[k] }) }));

  // dibujo: zapata de ancho fijo en pantalla
  const W = 560, ancho = 320, x0 = (W - ancho) / 2, esc = ancho / z.B;
  const yZap = 150, hZap = 34, yP = yZap + hZap;
  const qEsc = 150 / Math.max(z.qAdm * 1.3, Number.isFinite(r.qMax) ? r.qMax : 0, 1);
  const n = 20;
  // la presión mayor queda del lado hacia donde actúa el momento total (puede ser la izquierda)
  const izq = r.ladoMax === "izquierda";
  const presion = (t0: number) => {
    const t = izq ? 1 - t0 : t0;
    if (r.vuelca) return 0;
    if (r.dentroTercio) return r.qMin + (r.qMax - r.qMin) * t;
    const x = t * z.B, ini = z.B - r.largoContacto;
    return x < ini ? 0 : (r.qMax * (x - ini)) / r.largoContacto;
  };
  const colX = x0 + ancho / 2 + z.descentramiento * esc;

  return (
    <div className="simulador">
      <div className="panel-controles">
        <h3>Suelo</h3>
        <div className="escenarios">
          {(["firme", "relleno"] as const).map((k) => (
            <button key={k} className={`btn-sec ${z.qAdm === SUELOS_ZAPATA[k].qAdm && z.ks === SUELOS_ZAPATA[k].ks ? "activo" : ""}`} onClick={() => set({ qAdm: SUELOS_ZAPATA[k].qAdm, ks: SUELOS_ZAPATA[k].ks })}>{SUELOS_ZAPATA[k].nombre}</button>
          ))}
          <button className="btn-sec" onClick={() => setZ(CASO)}>Caso del curso</button>
        </div>
        <Num etiqueta="Presión admisible" valor={z.qAdm} min={5} max={60} paso={1} unidad="t/m²" onCambio={(v) => set({ qAdm: v })} />
        <Num etiqueta="Módulo de balasto" valor={z.ks} min={500} max={10000} paso={100} unidad="t/m³" onCambio={(v) => set({ ks: v })} />
        <h3>Zapata y cargas (servicio)</h3>
        <Num etiqueta="Lado B (dirección del momento)" valor={z.B} min={1} max={5} paso={0.1} unidad="m" onCambio={(v) => set({ B: v })} />
        <Num etiqueta="Lado L" valor={z.L} min={1} max={5} paso={0.1} unidad="m" onCambio={(v) => set({ L: v })} />
        <Num etiqueta="Carga axial P" valor={z.P} min={10} max={300} paso={5} unidad="t" onCambio={(v) => set({ P: v })} />
        <Num etiqueta="Momento M" valor={z.M} min={0} max={80} paso={1} unidad="t·m" onCambio={(v) => set({ M: v })} />
        <Num etiqueta="Profundidad de desplante Df" valor={z.Df ?? 0} min={0} max={4} paso={0.1} unidad="m" onCambio={(v) => set({ Df: v })} />
        <Num etiqueta="Columna descentrada" valor={Math.round(z.descentramiento * 100)} min={-50} max={50} paso={1} unidad="cm" onCambio={(v) => set({ descentramiento: v / 100 })} />
      </div>

      <div className="panel-resultados">
        <svg viewBox={`0 0 ${W} 340`} className="dibujo-zapata" role="img" aria-label={`Presión de contacto de ${f1(r.qMin)} a ${f1(r.qMax)} t/m² bajo una zapata de ${z.B} m`}>
          <rect x={colX - 22} y={40} width={44} height={yZap - 40} fill="#8A9BA8" />
          <rect x={x0} y={yZap} width={ancho} height={hZap} fill="#8A9BA8" />
          <line x1={colX} y1={8} x2={colX} y2={36} stroke="#C0392B" strokeWidth={4} markerEnd="url(#flecha)" />
          <text x={colX + 10} y={22} className="txt-carga">P = {z.P} t · M = {z.M} t·m{r.pesoPropio > 0 ? ` + ${f1(r.pesoPropio)} t de peso propio` : ""}</text>
          {[1, 2].map((k) => <line key={k} x1={x0 + (ancho * k) / 3} x2={x0 + (ancho * k) / 3} y1={yZap - 8} y2={yZap + hZap + 8} stroke="#2E3A46" strokeDasharray="4 3" />)}
          <text x={x0 + (2 * ancho) / 3 + 6} y={yZap - 8} className="txt-tercio">← tercio central</text>
          {Array.from({ length: n }, (_, i) => {
            const q = presion((i + 0.5) / n);
            const color = q > z.qAdm ? "#C0392B" : "#E8730C";
            return q > 0 ? <rect key={i} x={x0 + (i * ancho) / n} y={yP} width={ancho / n - 1} height={q * qEsc} fill={color} /> : null;
          })}
          <line x1={x0 - 30} x2={x0 + ancho + 30} y1={yP + z.qAdm * qEsc} y2={yP + z.qAdm * qEsc} stroke="#2E8B57" strokeWidth={2} strokeDasharray="8 5" />
          <text x={x0 + ancho + 34} y={yP + z.qAdm * qEsc + 4} className="txt-adm">q adm {z.qAdm}</text>
          {!r.vuelca && <text x={izq ? x0 + ancho + 6 : x0 - 6} y={yP + (r.dentroTercio ? r.qMin : 0) * qEsc + 16} textAnchor={izq ? "start" : "end"} className="txt-q">{f1(r.dentroTercio ? r.qMin : 0)}</text>}
          {!r.vuelca && <text x={izq ? x0 - 6 : x0 + ancho + 6} y={yP + r.qMax * qEsc - 4} textAnchor={izq ? "end" : "start"} className="txt-q fuerte">{f1(r.qMax)} t/m²</text>}
          {!r.dentroTercio && !r.vuelca && <text x={izq ? x0 + ancho - 6 : x0 + 6} y={yP + 22} textAnchor={izq ? "end" : "start"} className="txt-despega">se despega</text>}
          <defs><marker id="flecha" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill="#C0392B" /></marker></defs>
        </svg>
        <EtiquetaCalculo info={r.ref} />

        <div className="datos">
          <div className={`dato ${r.cumple ? "" : "mal"}`}><b>{r.vuelca ? "Sin equilibrio" : `${Math.round(r.utilizacion * 100)} %`}</b><span>de la presión admisible ({f1(r.qMax)} de {z.qAdm} t/m²) · {r.cumple ? "cumple" : "no cumple"}</span></div>
          <div className={`dato ${r.dentroTercio ? "" : "mal"}`}><b>e = {r.e.toFixed(2)} m</b><span>{r.dentroTercio ? `dentro del tercio central (≤ ${r.limiteTercio.toFixed(2)} m)` : `fuera del tercio central (> ${r.limiteTercio.toFixed(2)} m): en contacto solo ${r.largoContacto.toFixed(2)} m`}</span></div>
          <div className={`dato ${r.FSvolteo < 1.5 ? "mal" : ""}`}><b>FS = {Number.isFinite(r.FSvolteo) ? r.FSvolteo.toFixed(2) : "∞"}</b><span>al volteo (Pt · B/2 ÷ M; usual ≥ 1.5){r.pesoPropio > 0 ? ` · Pt = ${f1(r.Pt)} t con peso propio` : " · Df = 0: sin peso propio"}</span></div>
          <div className="dato"><b>{f1(r.asentamiento)} mm</b><span>asentamiento medio · {f1(r.giro)} mm de diferencia entre bordes</span></div>
        </div>

        <h3>El mismo caso en los dos suelos</h3>
        <table className="tabla-modos tabla-suelos">
          <thead><tr><th>Suelo</th><th>q máx / q adm</th><th>Asentamiento</th><th>Resultado</th></tr></thead>
          <tbody>
            {comparacion.map(({ k, s, r: c }) => (
              <tr key={k}>
                <td>{s.nombre}</td>
                <td>{c.vuelca ? "—" : `${f1(c.qMax)} / ${s.qAdm} t/m² (${Math.round(c.utilizacion * 100)} %)`}</td>
                <td>{f1(c.asentamiento)} mm</td>
                <td className={c.cumple ? "ok" : "mal"}><b>{c.cumple ? "Cumple" : "No cumple"}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="nota">Valores de suelo ilustrativos: la presión admisible y el módulo de balasto los define el estudio geotécnico para el nivel de desplante.</p>
      </div>
    </div>
  );
}
