import { useMemo, useState } from "react";
import { analizarPlanta, columnasCortas, mitadArriba, PLANTA_CURSO, type Hueco, type Muro, type Planta } from "../../engine/planta";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import { useModo } from "../../modo";
import CampoNumero from "../../components/CampoNumero";

const ESCENARIOS: { nombre: string; muros: Muro[]; huecos: Hueco[] }[] = [
  { nombre: "Original", muros: [], huecos: [] },
  { nombre: "Muro en una esquina", muros: [{ dir: "x", eje: 0, vano: 0 }], huecos: [] },
  { nombre: "Muro + hueco opuesto", muros: [{ dir: "x", eje: 0, vano: 0 }], huecos: [{ i: 2, j: 2, fraccion: 0.5 }] },
  { nombre: "Dos muros simétricos", muros: [{ dir: "x", eje: 0, vano: 0 }, { dir: "x", eje: 3, vano: 2 }], huecos: [] },
  { nombre: "Antepechos en un borde", muros: [0, 1, 2].map((v) => ({ dir: "x" as const, eje: 0, vano: v, altura: 1.2 / 3.5 })), huecos: [] },
];

/** Firma de muros y huecos, para saber si la planta es exactamente un escenario del curso. */
const firma = (muros: Muro[], huecos: Hueco[]) =>
  JSON.stringify([
    muros.map((m) => `${m.dir}${m.eje}-${m.vano}-${(m.altura ?? 1).toFixed(3)}`).sort(),
    huecos.map((h) => `${h.i}-${h.j}-${h.fraccion}-${h.lado ?? ""}`).sort(),
  ]);
const GEOMETRIA: (keyof Planta)[] = ["nx", "ny", "Lx", "Ly", "h", "bCol", "fc", "carga", "tMuro", "Em"];

const CLASE = { regular: "Regular", irregular: "Irregular", extrema: "Irregular extrema" } as const;

const Num = CampoNumero;

/** Al cambiar la cuadrícula, conservar los muros y huecos que siguen cabiendo. */
function recortar(p: Planta, nx: number, ny: number): Pick<Planta, "nx" | "ny" | "muros" | "huecos"> {
  return {
    nx,
    ny,
    muros: p.muros.filter((m) => (m.dir === "x" ? m.eje <= ny && m.vano < nx : m.eje <= nx && m.vano < ny)),
    huecos: p.huecos.filter((h) => h.i < nx && h.j < ny),
  };
}

export default function SimuladorPlanta() {
  const { modo } = useModo();
  const [p, setP] = useState<Planta>({ ...PLANTA_CURSO, muros: ESCENARIOS[1].muros, huecos: [] });
  const r = useMemo(() => analizarPlanta(p), [p]);
  const set = (c: Partial<Planta>) => setP({ ...p, ...c });
  const [hAnt, setHAnt] = useState(1.2); // altura de los antepechos (m)
  const fraccionAnt = (h: number, ha: number) => Math.min(0.9, ha / h);
  const cortas = columnasCortas(p);
  const escenarioActivo = ESCENARIOS.find(
    (e) => GEOMETRIA.every((k) => p[k] === PLANTA_CURSO[k]) && firma(e.muros, e.huecos) === firma(p.muros, p.huecos),
  )?.nombre;

  // dibujo
  const W = p.nx * p.Lx, H = p.ny * p.Ly;
  const esc = 440 / Math.max(W, H);
  const pad = 46;
  const X = (x: number) => pad + x * esc;
  const Y = (y: number) => pad + (H - y) * esc;

  const mismo = (q: Muro, m: Muro) => q.dir === m.dir && q.eje === m.eje && q.vano === m.vano;
  const muroEn = (m: Muro) => p.muros.find((q) => mismo(q, m));
  // ciclo al tocar un tramo: sin muro → muro completo → antepecho → sin muro
  const alternarMuro = (m: Muro) => {
    const q = muroEn(m);
    const resto = p.muros.filter((x) => !mismo(x, m));
    if (!q) set({ muros: [...resto, m] });
    else if ((q.altura ?? 1) >= 1) set({ muros: [...resto, { ...m, altura: fraccionAnt(p.h, hAnt) }] });
    else set({ muros: resto });
  };
  // al cambiar la altura del piso o de los antepechos, recalcular la fracción de todos los antepechos
  const conAntepechos = (muros: Muro[], h: number, ha: number) => muros.map((q) => ((q.altura ?? 1) < 1 ? { ...q, altura: fraccionAnt(h, ha) } : q));
  const huecoEn = (i: number, j: number) => p.huecos.find((h) => h.i === i && h.j === j);
  const alternarHueco = (i: number, j: number) => {
    const h = huecoEn(i, j);
    const resto = p.huecos.filter((q) => !(q.i === i && q.j === j));
    // ciclo: sin hueco → mitad superior → mitad inferior → vano completo → sin hueco
    if (!h) set({ huecos: [...resto, { i, j, fraccion: 0.5, lado: "arriba" }] });
    else if (h.fraccion === 0.5 && mitadArriba(h, p)) set({ huecos: [...resto, { i, j, fraccion: 0.5, lado: "abajo" }] });
    else if (h.fraccion === 0.5) set({ huecos: [...resto, { i, j, fraccion: 1 }] });
    else set({ huecos: resto });
  };

  const segmentos: Muro[] = [];
  for (let j = 0; j <= p.ny; j++) for (let i = 0; i < p.nx; i++) segmentos.push({ dir: "x", eje: j, vano: i });
  for (let i = 0; i <= p.nx; i++) for (let j = 0; j < p.ny; j++) segmentos.push({ dir: "y", eje: i, vano: j });
  const segCoords = (m: Muro) =>
    m.dir === "x"
      ? { x1: X(m.vano * p.Lx), y1: Y(m.eje * p.Ly), x2: X((m.vano + 1) * p.Lx), y2: Y(m.eje * p.Ly) }
      : { x1: X(m.eje * p.Lx), y1: Y(m.vano * p.Ly), x2: X(m.eje * p.Lx), y2: Y((m.vano + 1) * p.Ly) };

  const svgW = 2 * pad + W * esc, svgH = 2 * pad + H * esc;
  const maxBorde = Math.max(...r.X.bordes.map(Math.abs), ...r.Y.bordes.map(Math.abs), 1e-9);

  return (
    <div className="simulador sim-planta">
      <div className="panel-controles">
        <h3>Escenarios</h3>
        <div className="escenarios">
          {ESCENARIOS.map((e) => (
            <button key={e.nombre} className={`btn-sec ${escenarioActivo === e.nombre ? "activo" : ""}`} aria-pressed={escenarioActivo === e.nombre} onClick={() => { setHAnt(1.2); set({ ...PLANTA_CURSO, muros: e.muros, huecos: e.huecos }); }}>{e.nombre}</button>
          ))}
        </div>
        {modo === "clase" && <p className="ayuda">{escenarioActivo ? `Caso del curso: ${escenarioActivo}` : "Planta modificada: toca un escenario para volver al caso del curso."}</p>}
        <h3>Geometría</h3>
        <Num etiqueta="Vanos en X" valor={p.nx} min={1} max={5} paso={1} onCambio={(v) => set(recortar(p, Math.round(v), p.ny))} />
        <Num etiqueta="Vanos en Y" valor={p.ny} min={1} max={5} paso={1} onCambio={(v) => set(recortar(p, p.nx, Math.round(v)))} />
        <Num etiqueta="Luz en X" valor={p.Lx} min={3} max={10} paso={0.5} unidad="m" onCambio={(v) => set({ Lx: v })} />
        <Num etiqueta="Luz en Y" valor={p.Ly} min={3} max={10} paso={0.5} unidad="m" onCambio={(v) => set({ Ly: v })} />
        <Num etiqueta="Altura de piso" valor={p.h} min={2.5} max={5} paso={0.1} unidad="m" onCambio={(v) => set({ h: v, muros: conAntepechos(p.muros, v, hAnt) })} />
        <Num etiqueta="Altura de antepechos" valor={hAnt} min={0.6} max={2} paso={0.1} unidad="m" onCambio={(v) => { setHAnt(v); set({ muros: conAntepechos(p.muros, p.h, v) }); }} />
        <Num etiqueta="Columna (lado)" valor={Math.round(p.bCol * 100)} min={25} max={80} paso={5} unidad="cm" onCambio={(v) => set({ bCol: v / 100 })} />
        <h3>Materiales</h3>
        <Num etiqueta="f'c columnas" valor={p.fc} min={210} max={420} paso={10} unidad="kg/cm²" onCambio={(v) => set({ fc: v })} />
        <Num etiqueta="Espesor del muro" valor={Math.round(p.tMuro * 100)} min={10} max={25} paso={1} unidad="cm" onCambio={(v) => set({ tMuro: v / 100 })} />
        <Num etiqueta="Módulo mampostería" valor={p.Em / 10} min={2000} max={40000} paso={1000} unidad="kg/cm²" onCambio={(v) => set({ Em: v * 10 })} />
        <Num etiqueta="Peso de losa" valor={p.carga} min={0.5} max={2} paso={0.1} unidad="t/m²" onCambio={(v) => set({ carga: v })} />
      </div>

      <div className="panel-resultados">
        <p className="ayuda">Toca un tramo entre columnas: muro completo → antepecho → nada. Toca un vano: hueco en la mitad superior → mitad inferior → vano completo → nada.</p>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="planta" role="img" aria-label={`Planta de ${p.nx} por ${p.ny} vanos con ${p.muros.length} muros y ${p.huecos.length} huecos`}>
          <rect x={X(0)} y={Y(H)} width={W * esc} height={H * esc} fill="#EEF0F2" />
          {Array.from({ length: p.nx }, (_, i) =>
            Array.from({ length: p.ny }, (_, j) => {
              const h = huecoEn(i, j);
              const arriba = h ? mitadArriba(h, p) : false;
              let hy = j * p.Ly, hh = p.Ly;
              if (h?.fraccion === 0.5) { hh = p.Ly / 2; hy = arriba ? j * p.Ly + p.Ly / 2 : j * p.Ly; }
              return (
                <g key={`c${i}-${j}`} className="vano" onClick={() => alternarHueco(i, j)}>
                  <rect x={X(i * p.Lx)} y={Y((j + 1) * p.Ly)} width={p.Lx * esc} height={p.Ly * esc} fill="transparent" />
                  {h && <rect x={X(i * p.Lx) + 3} y={Y(hy + hh) + 3} width={p.Lx * esc - 6} height={hh * esc - 6} fill="#fff" stroke="#C0392B" strokeDasharray="6 4" strokeWidth={2} />}
                  {h && <text x={X((i + 0.5) * p.Lx)} y={Y(hy + hh / 2) + 5} textAnchor="middle" className="txt-hueco">Hueco</text>}
                </g>
              );
            }),
          )}
          {segmentos.map((m) => {
            const c = segCoords(m);
            const q = muroEn(m);
            const antepecho = q !== undefined && (q.altura ?? 1) < 1;
            return (
              <g key={`${m.dir}${m.eje}-${m.vano}`} className="tramo" onClick={() => alternarMuro(m)}>
                <title>{!q ? "Sin muro" : antepecho ? "Antepecho (columna corta)" : "Muro completo"}</title>
                <line {...c} className="zona-tactil" stroke="transparent" strokeWidth={22} />
                <line {...c}
                  stroke={!q ? "#B8C2CB" : antepecho ? "#F2B134" : "#E8730C"}
                  strokeWidth={!q ? 2 : antepecho ? 7 : 12}
                  strokeDasharray={!q ? "5 5" : antepecho ? "10 4" : undefined} />
              </g>
            );
          })}
          {Array.from({ length: p.nx + 1 }, (_, i) =>
            Array.from({ length: p.ny + 1 }, (_, j) => {
              const corta = cortas.has(`${i},${j}`);
              return <rect key={`k${i}-${j}`} x={X(i * p.Lx) - 7} y={Y(j * p.Ly) - 7} width={14} height={14} fill={corta ? "#C0392B" : "#2E3A46"} stroke={corta ? "#fff" : "none"} strokeWidth={2} pointerEvents="none" />;
            }),
          )}
          <line x1={X(r.CM[0])} y1={Y(r.CM[1])} x2={X(r.CR[0])} y2={Y(r.CR[1])} stroke="#C0392B" strokeWidth={2} strokeDasharray="4 3" pointerEvents="none" />
          <circle cx={X(r.CM[0])} cy={Y(r.CM[1])} r={9} fill="#2E3A46" stroke="#fff" strokeWidth={2} pointerEvents="none" />
          <text x={X(r.CM[0]) + 12} y={Y(r.CM[1]) - 8} className="txt-cm" pointerEvents="none">CM</text>
          <rect x={X(r.CR[0]) - 8} y={Y(r.CR[1]) - 8} width={16} height={16} fill="#E8730C" stroke="#fff" strokeWidth={2} transform={`rotate(45 ${X(r.CR[0])} ${Y(r.CR[1])})`} pointerEvents="none" />
          <text x={X(r.CR[0]) + 12} y={Y(r.CR[1]) + 18} className="txt-cr" pointerEvents="none">CR</text>
          <text x={X(W / 2)} y={svgH - 10} textAnchor="middle" className="txt-cota">{W.toFixed(1)} m</text>
          <text x={14} y={Y(H / 2)} textAnchor="middle" className="txt-cota" transform={`rotate(-90 14 ${Y(H / 2)})`}>{H.toFixed(1)} m</text>
        </svg>
        <p className="leyenda-planta">
          <span><i className="ley-muro" /> Muro</span>
          <span><i className="ley-ante" /> Antepecho</span>
          <span><i className="ley-corta" /> Columna corta{cortas.size ? ` (${cortas.size})` : ""}</span>
        </p>
        <EtiquetaCalculo info={r.ref} />
        {cortas.size > 0 && (
          <p className="aviso">
            {cortas.size} columna{cortas.size > 1 ? "s" : ""} acortada{cortas.size > 1 ? "s" : ""} por antepechos: hasta ×{Math.max(...[...cortas.values()].flatMap((c) => [c.fx, c.fy])).toFixed(1)} más rígida{cortas.size > 1 ? "s" : ""} en esa dirección. Atraen más cortante: revísalas en la pestaña «Columna corta».
          </p>
        )}

        <div className="datos">
          <div className="dato"><b>({r.CM[0].toFixed(2)}, {r.CM[1].toFixed(2)})</b><span>Centro de masa (m)</span></div>
          <div className="dato"><b>({r.CR[0].toFixed(2)}, {r.CR[1].toFixed(2)})</b><span>Centro de rigidez (m)</span></div>
          <div className="dato"><b>ex {Math.abs(r.ex).toFixed(2)} · ey {Math.abs(r.ey).toFixed(2)} m</b><span>Excentricidad ({Math.round((Math.abs(r.ex) / W) * 100)} % y {Math.round((Math.abs(r.ey) / H) * 100)} % del ancho)</span></div>
        </div>

        <div className="direcciones">
          {(["X", "Y"] as const).map((d) => {
            const R = r[d];
            return (
              <div key={d} className={`tarjeta-dir clase-${R.clasificacion}`}>
                <h4>Sismo en {d}</h4>
                <p className="relacion"><b>{R.relacionAccidental.toFixed(2)}</b> Δmáx/Δprom con torsión accidental <span className="chip">{CLASE[R.clasificacion]}</span></p>
                <p className="ayuda">Sin torsión accidental: {R.relacion.toFixed(2)} · Los muros toman {Math.round(R.cortanteMuros)} % del cortante</p>
                {R.Ax > 1 && <p className="ayuda"><b>Ax = {R.Ax.toFixed(2)}</b>: la torsión accidental se amplifica (ASCE 7-22, 12.8.4.3)</p>}
                {R.bordes.map((b, k) => (
                  <div key={k} className="barra-borde">
                    <span>{d === "X" ? (k === 0 ? "Borde inferior" : "Borde superior") : k === 0 ? "Borde izquierdo" : "Borde derecho"}</span>
                    <i style={{ width: `${(Math.abs(b) / maxBorde) * 100}%` }} />
                    <small>{Math.abs(b).toFixed(1)} mm</small>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        <p className="nota">Desplazamientos por cada 100 t de fuerza lateral en el centro de masa. Criterio: más de 1.2 irregular, más de 1.4 extrema.</p>

        <h3>Modos de vibración</h3>
        <table className="tabla-modos">
          <thead><tr><th>Modo</th><th>T (s)</th><th>Participación de masa</th></tr></thead>
          <tbody>
            {r.modos.map((m, k) => (
              <tr key={k}>
                <td>{k + 1}</td>
                <td>{m.T.toFixed(3)}</td>
                <td>
                  <div className="barra-modo" aria-label={`X ${m.x.toFixed(0)} %, Y ${m.y.toFixed(0)} %, giro ${m.giro.toFixed(0)} %`}>
                    {m.x >= 1 && <i className="mx" style={{ width: `${m.x}%` }}>{m.x >= 12 ? `X ${m.x.toFixed(0)} %` : ""}</i>}
                    {m.y >= 1 && <i className="my" style={{ width: `${m.y}%` }}>{m.y >= 12 ? `Y ${m.y.toFixed(0)} %` : ""}</i>}
                    {m.giro >= 1 && <i className="mg" style={{ width: `${m.giro}%` }}>{m.giro >= 12 ? `Giro ${m.giro.toFixed(0)} %` : ""}</i>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {modo === "clase" && <p className="nota">Señal de alarma: un modo de traslación que arrastra giro, o un primer modo de giro.</p>}
      </div>
    </div>
  );
}
