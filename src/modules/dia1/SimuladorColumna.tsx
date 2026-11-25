import { useMemo, useState } from "react";
import { diagramaPM, revisarDemanda, type SeccionColumna } from "../../engine/columna";
import { revisarCuantia } from "../../engine/cuantia";
import { AREA_VARILLA } from "../../engine/tipos";
import GraficaXY from "../../components/GraficaXY";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import { useModo } from "../../modo";

interface Demanda {
  nombre: string;
  Pu: number;
  Mu: number;
}

const CASO_CURSO: { seccion: SeccionColumna; fcReal: number; demandas: Demanda[] } = {
  seccion: { b: 40, h: 40, recubrimiento: 6, varilla: 6, barrasPorCara: 3, barrasIntermedias: 1, fc: 280, fy: 4200 },
  fcReal: 210,
  demandas: [
    { nombre: "A · interior", Pu: 215, Mu: 5 },
    { nombre: "B · borde", Pu: 150, Mu: 10 },
    { nombre: "C · esquina", Pu: 60, Mu: 12 },
  ],
};

const COLORES = ["#C0392B", "#F2B134", "#2E8B57", "#5B6B7A", "#8E44AD", "#1F77B4"];

function Campo(props: { etiqueta: string; valor: number; min: number; max: number; paso: number; unidad?: string; onCambio: (v: number) => void }) {
  const { etiqueta, valor, min, max, paso, unidad, onCambio } = props;
  // Texto mientras se escribe: solo se aplica si es un número dentro de [min, max];
  // al salir del campo vuelve al último valor válido (evita b = 0, campos vacíos, etc.).
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => { setTexto(null); onCambio(Number(e.target.value)); }} />
      <input
        type="number"
        min={min}
        max={max}
        step={paso}
        value={texto ?? valor}
        onChange={(e) => {
          setTexto(e.target.value);
          const v = Number(e.target.value);
          if (e.target.value.trim() !== "" && Number.isFinite(v) && v >= min && v <= max) onCambio(v);
        }}
        onBlur={() => setTexto(null)}
      />
      {unidad && <small>{unidad}</small>}
    </label>
  );
}

function SeccionDibujo({ s }: { s: SeccionColumna }) {
  const k = 160 / Math.max(s.b, s.h);
  const w = s.b * k, h = s.h * k, r = s.recubrimiento * k;
  const n = Math.max(2, s.barrasPorCara), m = Math.max(0, s.barrasIntermedias);
  const bars: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const x = r + ((w - 2 * r) * i) / (n - 1);
    bars.push([x, r], [x, h - r]);
  }
  for (let j = 1; j <= m; j++) {
    const y = r + ((h - 2 * r) * j) / (m + 1);
    bars.push([r, y], [w - r, y]);
  }
  const d = Math.max(6, Math.sqrt(AREA_VARILLA[s.varilla]) * 4);
  return (
    <svg viewBox={`-10 -10 ${w + 20} ${h + 20}`} className="seccion" role="img" aria-label={`Sección ${s.b} por ${s.h} cm con ${bars.length} varillas No. ${s.varilla}`}>
      <rect x={0} y={0} width={w} height={h} fill="#8A9BA8" />
      <rect x={r * 0.55} y={r * 0.55} width={w - 1.1 * r} height={h - 1.1 * r} fill="none" stroke="#2E3A46" strokeWidth={2.5} />
      {bars.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={d / 2} fill="#E8730C" />)}
    </svg>
  );
}

export default function SimuladorColumna() {
  const { modo } = useModo();
  const [s, setS] = useState<SeccionColumna>(CASO_CURSO.seccion);
  const [fcReal, setFcReal] = useState(CASO_CURSO.fcReal);
  const [demandas, setDemandas] = useState<Demanda[]>(CASO_CURSO.demandas);

  const dDis = useMemo(() => diagramaPM(s), [s]);
  const dReal = useMemo(() => diagramaPM({ ...s, fc: fcReal }), [s, fcReal]);
  const cuantia = revisarCuantia(dDis.cuantia);
  const set = (c: Partial<SeccionColumna>) => setS({ ...s, ...c });
  const pct = (a: number, b: number) => `${b >= a ? "+" : "−"}${Math.abs(Math.round((b / a - 1) * 100))} %`;
  const raiz = Math.sqrt(fcReal / s.fc);
  // Recubrimiento al centro recomendado: 4 cm libres (ACI 318-19, 20.5.1.3.1) + estribo No. 3 + media varilla
  const db = Math.sqrt((4 * AREA_VARILLA[s.varilla]) / Math.PI);
  const recMin = 4 + 0.95 + db / 2;

  return (
    <div className="simulador">
      <div className="panel-controles">
        <h3>Sección</h3>
        <SeccionDibujo s={s} />
        <Campo etiqueta="Ancho b" valor={s.b} min={20} max={100} paso={5} unidad="cm" onCambio={(v) => set({ b: v })} />
        <Campo etiqueta="Peralte h" valor={s.h} min={20} max={100} paso={5} unidad="cm" onCambio={(v) => set({ h: v })} />
        <Campo etiqueta="Recubrimiento al centro" valor={s.recubrimiento} min={4} max={10} paso={0.5} unidad="cm" onCambio={(v) => set({ recubrimiento: v })} />
        {s.recubrimiento < recMin - 1e-9 && (
          <p className="aviso">
            Menor a {recMin.toFixed(1)} cm: no alcanza los 4 cm libres de ACI 318-19 (20.5.1.3.1) con estribo No. 3 y varilla No. {s.varilla}.
          </p>
        )}
        <label className="campo">
          <span>Varilla</span>
          <select value={s.varilla} onChange={(e) => set({ varilla: Number(e.target.value) })}>
            {Object.keys(AREA_VARILLA).map((n) => <option key={n} value={n}>No. {n}</option>)}
          </select>
        </label>
        <Campo etiqueta="Varillas por cara" valor={s.barrasPorCara} min={2} max={8} paso={1} onCambio={(v) => set({ barrasPorCara: v })} />
        <Campo etiqueta="Intermedias por lado" valor={s.barrasIntermedias} min={0} max={6} paso={1} onCambio={(v) => set({ barrasIntermedias: v })} />
        <h3>Concreto y acero</h3>
        <Campo etiqueta="f'c de diseño" valor={s.fc} min={175} max={420} paso={5} unidad="kg/cm²" onCambio={(v) => set({ fc: v })} />
        {s.fc < 210 && (
          <p className="aviso">
            En marcos especiales (zona sísmica) ACI 318-19 pide f'c ≥ 210 kg/cm² (Tabla 19.2.1.1). El mínimo general es 175 kg/cm².
          </p>
        )}
        <Campo etiqueta="f'c real (ensayos)" valor={fcReal} min={100} max={420} paso={5} unidad="kg/cm²" onCambio={setFcReal} />
        <Campo etiqueta="fy" valor={s.fy} min={2800} max={5000} paso={100} unidad="kg/cm²" onCambio={(v) => set({ fy: v })} />
        {modo === "clase" && (
          <button className="btn-sec" onClick={() => { setS(CASO_CURSO.seccion); setFcReal(CASO_CURSO.fcReal); setDemandas(CASO_CURSO.demandas); }}>
            Cargar el caso del curso (280 → 210)
          </button>
        )}
      </div>

      <div className="panel-resultados">
        <GraficaXY
          tituloX="Momento φMn (t·m)"
          tituloY="Carga axial φPn (t)"
          series={[
            { nombre: `f'c = ${s.fc} (diseño)`, puntos: dDis.diseno.map((p) => ({ x: p.M, y: p.P })), color: "#2E3A46" },
            { nombre: `f'c = ${fcReal} (real)`, puntos: dReal.diseno.map((p) => ({ x: p.M, y: p.P })), color: "#E8730C" },
          ]}
          marcadores={demandas.map((d, i) => ({ nombre: d.nombre, x: d.Mu, y: d.Pu, color: COLORES[i % COLORES.length] }))}
        />
        <EtiquetaCalculo info={dDis.ref} />

        <div className="datos">
          <div className="dato"><b>{dDis.phiPnMax.toFixed(0)} → {dReal.phiPnMax.toFixed(0)} t</b><span>Compresión máxima ({pct(dDis.phiPnMax, dReal.phiPnMax)})</span></div>
          <div className="dato"><b>{dDis.phiMo.toFixed(1)} → {dReal.phiMo.toFixed(1)} t·m</b><span>Flexión pura ({pct(dDis.phiMo, dReal.phiMo)})</span></div>
          <div className="dato didactico"><b>{pct(1, raiz)}</b><span>Corte del concreto y rigidez (∝ √f'c) · didáctico</span></div>
          <div className={`dato ${cuantia.cumpleGeneral ? "" : "mal"}`}><b>ρ = {(dDis.cuantia * 100).toFixed(2)} %</b><span>{cuantia.mensaje}</span></div>
        </div>

        <h3>Cargas de cada columna (mayoradas)</h3>
        <div className="tabla-envoltura">
        <table className="tabla-demandas">
          <thead>
            <tr><th>Columna</th><th>Pu (t)</th><th>Mu (t·m)</th><th>Con {s.fc}</th><th>Con {fcReal}</th><th /></tr>
          </thead>
          <tbody>
            {demandas.map((d, i) => {
              const a = revisarDemanda(dDis, d.Pu, d.Mu), b = revisarDemanda(dReal, d.Pu, d.Mu);
              const celda = (r: typeof a) => (
                <td className={r.cumple ? "ok" : "mal"}>{r.cumple ? "Cumple" : "No cumple"}<small>{Number.isFinite(r.utilizacion) ? ` (${Math.round(r.utilizacion * 100)} %)` : " (Pu > φPn,máx)"}</small></td>
              );
              const upd = (c: Partial<Demanda>) => setDemandas(demandas.map((x, k) => (k === i ? { ...x, ...c } : x)));
              return (
                <tr key={i}>
                  <td><i className="punto" style={{ background: COLORES[i % COLORES.length] }} /><input value={d.nombre} onChange={(e) => upd({ nombre: e.target.value })} aria-label="Nombre de la columna" /></td>
                  <td><input type="number" value={d.Pu} onChange={(e) => upd({ Pu: Number(e.target.value) })} aria-label="Pu" /></td>
                  <td><input type="number" value={d.Mu} onChange={(e) => upd({ Mu: Number(e.target.value) })} aria-label="Mu" /></td>
                  {celda(a)}
                  {celda(b)}
                  <td><button className="quitar" aria-label="Quitar columna" onClick={() => setDemandas(demandas.filter((_, k) => k !== i))}>×</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <button className="btn-sec" onClick={() => setDemandas([...demandas, { nombre: `Columna ${demandas.length + 1}`, Pu: 100, Mu: 8 }])}>+ Agregar columna</button>
        <p className="nota">Diagrama en la dirección de h. No incluye esbeltez ni flexión biaxial: la revisión completa la hace el calculista.</p>
      </div>
    </div>
  );
}
