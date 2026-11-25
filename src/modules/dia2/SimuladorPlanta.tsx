import { useMemo, useState } from "react";
import { analizarPlanta, PLANTA_CURSO, type Hueco, type Muro, type Planta } from "../../engine/planta";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import { useModo } from "../../modo";
import CampoNumero from "../../components/CampoNumero";

const ESCENARIOS: { nombre: string; muros: Muro[]; huecos: Hueco[] }[] = [
  { nombre: "Original", muros: [], huecos: [] },
  { nombre: "Muro en una esquina", muros: [{ dir: "x", eje: 0, vano: 0 }], huecos: [] },
  { nombre: "Muro + hueco opuesto", muros: [{ dir: "x", eje: 0, vano: 0 }], huecos: [{ i: 2, j: 2, fraccion: 0.5 }] },
  { nombre: "Dos muros simétricos", muros: [{ dir: "x", eje: 0, vano: 0 }, { dir: "x", eje: 3, vano: 2 }], huecos: [] },
];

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

  // dibujo
  const W = p.nx * p.Lx, H = p.ny * p.Ly;
  const esc = 440 / Math.max(W, H);
  const pad = 46;
  const X = (x: number) => pad + x * esc;
  const Y = (y: number) => pad + (H - y) * esc;

  const hayMuro = (m: Muro) => p.muros.some((q) => q.dir === m.dir && q.eje === m.eje && q.vano === m.vano);
  const alternarMuro = (m: Muro) => set({ muros: hayMuro(m) ? p.muros.filter((q) => !(q.dir === m.dir && q.eje === m.eje && q.vano === m.vano)) : [...p.muros, m] });
  const huecoEn = (i: number, j: number) => p.huecos.find((h) => h.i === i && h.j === j);
  const alternarHueco = (i: number, j: number) => {
    const h = huecoEn(i, j);
    const resto = p.huecos.filter((q) => !(q.i === i && q.j === j));
    if (!h) set({ huecos: [...resto, { i, j, fraccion: 0.5 }] });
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
            <button key={e.nombre} className="btn-sec" onClick={() => set({ ...PLANTA_CURSO, muros: e.muros, huecos: e.huecos })}>{e.nombre}</button>
          ))}
        </div>
        <h3>Geometría</h3>
        <Num etiqueta="Vanos en X" valor={p.nx} min={1} max={5} paso={1} onCambio={(v) => set(recortar(p, Math.round(v), p.ny))} />
        <Num etiqueta="Vanos en Y" valor={p.ny} min={1} max={5} paso={1} onCambio={(v) => set(recortar(p, p.nx, Math.round(v)))} />
        <Num etiqueta="Luz en X" valor={p.Lx} min={3} max={10} paso={0.5} unidad="m" onCambio={(v) => set({ Lx: v })} />
        <Num etiqueta="Luz en Y" valor={p.Ly} min={3} max={10} paso={0.5} unidad="m" onCambio={(v) => set({ Ly: v })} />
        <Num etiqueta="Altura de piso" valor={p.h} min={2.5} max={5} paso={0.1} unidad="m" onCambio={(v) => set({ h: v })} />
        <Num etiqueta="Columna (lado)" valor={Math.round(p.bCol * 100)} min={25} max={80} paso={5} unidad="cm" onCambio={(v) => set({ bCol: v / 100 })} />
        <h3>Materiales</h3>
        <Num etiqueta="f'c columnas" valor={p.fc} min={210} max={420} paso={10} unidad="kg/cm²" onCambio={(v) => set({ fc: v })} />
        <Num etiqueta="Espesor del muro" valor={Math.round(p.tMuro * 100)} min={10} max={25} paso={1} unidad="cm" onCambio={(v) => set({ tMuro: v / 100 })} />
        <Num etiqueta="Módulo mampostería" valor={p.Em / 10} min={2000} max={40000} paso={1000} unidad="kg/cm²" onCambio={(v) => set({ Em: v * 10 })} />
        <Num etiqueta="Peso de losa" valor={p.carga} min={0.5} max={2} paso={0.1} unidad="t/m²" onCambio={(v) => set({ carga: v })} />
      </div>

      <div className="panel-resultados">
        <p className="ayuda">Toca un tramo entre columnas para poner o quitar un muro. Toca un vano para abrir un hueco (medio vano → vano completo → sin hueco).</p>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="planta" role="img" aria-label={`Planta de ${p.nx} por ${p.ny} vanos con ${p.muros.length} muros y ${p.huecos.length} huecos`}>
          <rect x={X(0)} y={Y(H)} width={W * esc} height={H * esc} fill="#EEF0F2" />
          {Array.from({ length: p.nx }, (_, i) =>
            Array.from({ length: p.ny }, (_, j) => {
              const h = huecoEn(i, j);
              const arriba = (j + 0.5) * p.Ly >= H / 2;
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
            const activo = hayMuro(m);
            return (
              <g key={`${m.dir}${m.eje}-${m.vano}`} className="tramo" onClick={() => alternarMuro(m)}>
                <line {...c} stroke="transparent" strokeWidth={22} />
                <line {...c} stroke={activo ? "#E8730C" : "#B8C2CB"} strokeWidth={activo ? 12 : 2} strokeDasharray={activo ? undefined : "5 5"} />
              </g>
            );
          })}
          {Array.from({ length: p.nx + 1 }, (_, i) =>
            Array.from({ length: p.ny + 1 }, (_, j) => <rect key={`k${i}-${j}`} x={X(i * p.Lx) - 7} y={Y(j * p.Ly) - 7} width={14} height={14} fill="#2E3A46" pointerEvents="none" />),
          )}
          <line x1={X(r.CM[0])} y1={Y(r.CM[1])} x2={X(r.CR[0])} y2={Y(r.CR[1])} stroke="#C0392B" strokeWidth={2} strokeDasharray="4 3" pointerEvents="none" />
          <circle cx={X(r.CM[0])} cy={Y(r.CM[1])} r={9} fill="#2E3A46" stroke="#fff" strokeWidth={2} pointerEvents="none" />
          <text x={X(r.CM[0]) + 12} y={Y(r.CM[1]) - 8} className="txt-cm" pointerEvents="none">CM</text>
          <rect x={X(r.CR[0]) - 8} y={Y(r.CR[1]) - 8} width={16} height={16} fill="#E8730C" stroke="#fff" strokeWidth={2} transform={`rotate(45 ${X(r.CR[0])} ${Y(r.CR[1])})`} pointerEvents="none" />
          <text x={X(r.CR[0]) + 12} y={Y(r.CR[1]) + 18} className="txt-cr" pointerEvents="none">CR</text>
          <text x={X(W / 2)} y={svgH - 10} textAnchor="middle" className="txt-cota">{W.toFixed(1)} m</text>
          <text x={14} y={Y(H / 2)} textAnchor="middle" className="txt-cota" transform={`rotate(-90 14 ${Y(H / 2)})`}>{H.toFixed(1)} m</text>
        </svg>
        <EtiquetaCalculo info={r.ref} />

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
