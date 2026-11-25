import { useState } from "react";
import { analizarPilotes, PERFIL_ESTUDIO, PERFIL_REAL, type Estrato, type Pilotaje } from "../../engine/cimentacion";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import CampoNumero from "../../components/CampoNumero";

const CASO: Pilotaje = { D: 0.6, L: 12, FS: 2.5, nPilotes: 4, cargaTotal: 300, hNegativa: 0 };

/** Casilla de la tabla de estratos: se puede borrar y reescribir; solo aplica valores válidos. */
function CeldaNum({ valor, min, paso, etiqueta, onCambio }: { valor: number; min: number; paso: number; etiqueta: string; onCambio: (v: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <input type="number" step={paso} min={min} value={texto ?? valor} aria-label={etiqueta}
      onChange={(ev) => {
        setTexto(ev.target.value);
        const v = Number(ev.target.value.replace(",", "."));
        if (ev.target.value.trim() !== "" && Number.isFinite(v) && v >= min) onCambio(v);
      }}
      onBlur={() => setTexto(null)} />
  );
}
const COLORES = ["#B9A88F", "#8A9BA8", "#6E7F8D", "#C9B99A", "#5B6B7A"];

const Num = CampoNumero;

function EditorPerfil({ titulo, perfil, onCambio }: { titulo: string; perfil: Estrato[]; onCambio: (p: Estrato[]) => void }) {
  const upd = (i: number, c: Partial<Estrato>) => onCambio(perfil.map((e, k) => (k === i ? { ...e, ...c } : e)));
  return (
    <div className="editor-perfil">
      <h4>{titulo}</h4>
      <table>
        <thead><tr><th>Estrato</th><th>Espesor (m)</th><th>fs (t/m²)</th><th>qp (t/m²)</th><th /></tr></thead>
        <tbody>
          {perfil.map((e, i) => (
            <tr key={i}>
              <td><input value={e.nombre} onChange={(ev) => upd(i, { nombre: ev.target.value })} aria-label="Nombre del estrato" /></td>
              <td><CeldaNum valor={e.espesor} min={0.5} paso={0.5} etiqueta="Espesor" onCambio={(v) => upd(i, { espesor: v })} /></td>
              <td><CeldaNum valor={e.fs} min={0} paso={0.1} etiqueta="Fricción del fuste" onCambio={(v) => upd(i, { fs: v })} /></td>
              <td><CeldaNum valor={e.qp} min={0} paso={1} etiqueta="Capacidad de punta" onCambio={(v) => upd(i, { qp: v })} /></td>
              <td><button className="quitar" aria-label="Quitar estrato" onClick={() => onCambio(perfil.filter((_, k) => k !== i))} disabled={perfil.length === 1}>×</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="btn-sec" onClick={() => onCambio([...perfil, { nombre: "Nuevo estrato", espesor: 4, fs: 4, qp: 100 }])}>+ Estrato</button>
    </div>
  );
}

export default function SimuladorPilotes() {
  const [p, setP] = useState<Pilotaje>(CASO);
  const [estudio, setEstudio] = useState<Estrato[]>(PERFIL_ESTUDIO);
  const [real, setReal] = useState<Estrato[]>(PERFIL_REAL);
  const set = (c: Partial<Pilotaje>) => setP({ ...p, ...c });
  const casos = [
    { titulo: "Según el estudio", perfil: estudio, r: analizarPilotes(estudio, p) },
    { titulo: "Lo encontrado en obra", perfil: real, r: analizarPilotes(real, p) },
  ];

  const prof = Math.max(...casos.map((c) => c.r.profundidadPerfil), p.L);
  const H = 360, esc = H / prof, colW = 150;

  return (
    <div className="simulador">
      <div className="panel-controles">
        <h3>Pilotes</h3>
        <Num etiqueta="Diámetro" valor={Math.round(p.D * 100)} min={30} max={150} paso={5} unidad="cm" onCambio={(v) => set({ D: v / 100 })} />
        <Num etiqueta="Longitud" valor={p.L} min={2} max={40} paso={0.5} unidad="m" onCambio={(v) => set({ L: v })} />
        <Num etiqueta="Número de pilotes" valor={p.nPilotes} min={1} max={16} paso={1} onCambio={(v) => set({ nPilotes: v })} />
        <Num etiqueta="Carga en el cabezal" valor={p.cargaTotal} min={20} max={1500} paso={10} unidad="t" onCambio={(v) => set({ cargaTotal: v })} />
        <Num etiqueta="Suelo que se asienta (fricción negativa)" valor={p.hNegativa ?? 0} min={0} max={30} paso={0.5} unidad="m" onCambio={(v) => set({ hNegativa: v })} />
        <Num etiqueta="Factor de seguridad" valor={p.FS} min={2} max={4} paso={0.1} onCambio={(v) => set({ FS: v })} />
        <button className="btn-sec" onClick={() => { setP(CASO); setEstudio(PERFIL_ESTUDIO); setReal(PERFIL_REAL); }}>Caso del curso</button>
        <EditorPerfil titulo="Perfil según el estudio" perfil={estudio} onCambio={setEstudio} />
        <EditorPerfil titulo="Perfil encontrado en obra" perfil={real} onCambio={setReal} />
      </div>

      <div className="panel-resultados">
        <svg viewBox={`0 0 ${2 * colW + 140} ${H + 50}`} className="dibujo-perfiles" role="img" aria-label="Perfiles de suelo según el estudio y en obra, con el pilote">
          {Array.from({ length: Math.floor(prof / 4) + 1 }, (_, k) => k * 4).map((d) => (
            <text key={d} x={36} y={30 + d * esc + 4} textAnchor="end" className="txt-prof">{d} m</text>
          ))}
          {casos.map((c, j) => {
            const x = 50 + j * (colW + 40);
            let tope = 0;
            return (
              <g key={c.titulo}>
                <text x={x + colW / 2} y={18} textAnchor="middle" className="txt-titulo">{c.titulo}</text>
                {c.perfil.map((e, k) => {
                  const y = 30 + tope * esc, h = e.espesor * esc;
                  tope += e.espesor;
                  return (
                    <g key={k}>
                      <rect x={x} y={y} width={colW} height={h} fill={COLORES[k % COLORES.length]} stroke="#fff" />
                      {h > 16 && <text x={x + 6} y={y + 15} className="txt-estrato">{e.nombre}</text>}
                    </g>
                  );
                })}
                <rect x={x + colW * 0.75 - 6} y={30} width={12} height={Math.min(p.L, c.r.profundidadPerfil) * esc} fill="#E8730C" />
                {c.r.fueraDePerfil && <rect x={x + colW * 0.75 - 6} y={30 + c.r.profundidadPerfil * esc} width={12} height={(p.L - c.r.profundidadPerfil) * esc} fill="none" stroke="#C0392B" strokeDasharray="4 3" strokeWidth={2} />}
                {(p.hNegativa ?? 0) > 0 && <rect x={x + colW * 0.75 + 8} y={30} width={5} height={Math.min(p.hNegativa ?? 0, p.L) * esc} fill="#C0392B" opacity={0.8}><title>Fricción negativa</title></rect>}
                <rect x={x + colW * 0.75 - 22} y={22} width={44} height={10} fill="#E8730C" />
                {c.r.longitudNecesaria !== null && c.r.longitudNecesaria > p.L && (
                  <>
                    <line x1={x + colW * 0.75} x2={x + colW * 0.75} y1={30 + p.L * esc} y2={30 + c.r.longitudNecesaria * esc} stroke="#C0392B" strokeWidth={3} strokeDasharray="5 4" />
                    <text x={x + colW * 0.75 - 8} y={30 + c.r.longitudNecesaria * esc + 16} textAnchor="end" className="txt-falta">necesita {c.r.longitudNecesaria} m</text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <EtiquetaCalculo info={casos[0].r.ref} />

        <div className="tabla-envoltura">
        <table className="tabla-modos tabla-pilotes">
          <thead><tr><th /><th>Fuste</th><th>Punta</th><th>Admisible</th><th>Demanda{(p.hNegativa ?? 0) > 0 ? " + arrastre" : ""}</th><th>Resultado</th></tr></thead>
          <tbody>
            {casos.map((c) => (
              <tr key={c.titulo}>
                <td><b>{c.titulo}</b><small>punta en: {c.r.estratoPunta} · empotrada {c.r.empotramiento.toFixed(1)} m{c.r.empotramientoOk ? "" : ` (< 3D = ${(3 * p.D).toFixed(1)} m)`}</small></td>
                <td>{c.r.Qs.toFixed(0)} t</td>
                <td>{c.r.Qp.toFixed(0)} t</td>
                <td><b>{c.r.Qadm.toFixed(0)} t</b></td>
                <td>{c.r.demanda.toFixed(0)} t{c.r.Qneg > 0 ? <small>incluye {c.r.Qneg.toFixed(0)} t de arrastre</small> : null}</td>
                <td className={c.r.cumple ? "ok" : "mal"}><b>{c.r.cumple ? "Cumple" : "No cumple"}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>

        {casos.map((c) => c.r.fueraDePerfil && <p key={c.titulo} className="aviso">{c.titulo}: el pilote ({p.L} m) es más largo que el perfil conocido ({c.r.profundidadPerfil} m). Debajo no se cuenta fricción y la punta se supone en «{c.r.estratoPunta}»: hace falta un sondeo más profundo.</p>)}
        {casos.map((c) => !c.r.empotramientoOk && !c.r.fueraDePerfil && <p key={"e" + c.titulo} className="aviso">{c.titulo}: la punta entra solo {c.r.empotramiento.toFixed(1)} m en «{c.r.estratoPunta}»; lo usual es al menos 3D = {(3 * p.D).toFixed(1)} m para contar con su capacidad de punta.</p>)}
        {!casos[1].r.cumple && (
          <div className="datos">
            <div className="dato mal"><b>{Math.round((casos[1].r.Qadm / casos[1].r.demanda) * 100)} %</b><span>de la capacidad necesaria con el suelo real</span></div>
            <div className="dato"><b>{casos[1].r.longitudNecesaria === null ? "No alcanza" : `${casos[1].r.longitudNecesaria} m`}</b><span>longitud mínima por capacidad (más el empotramiento que pida el geotecnista)</span></div>
            <div className="dato"><b>{casos[1].r.pilotesNecesarios === null ? "Sin capacidad" : `${casos[1].r.pilotesNecesarios} pilotes`}</b><span>harían falta con {p.L} m de longitud (el cabezal se rediseña)</span></div>
          </div>
        )}
        <p className="nota">fs: fricción unitaria última del fuste; qp: capacidad unitaria última de la punta. Valores ilustrativos; los define el geotecnista. La fricción negativa aparece cuando el suelo alrededor del pilote se asienta (relleno reciente, arcilla blanda que consolida): ese tramo no sostiene y además arrastra el pilote hacia abajo. No incluye eficiencia de grupo ni asentamiento del grupo.</p>
      </div>
    </div>
  );
}
