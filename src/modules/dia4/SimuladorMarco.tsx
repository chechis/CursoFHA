import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ARMADO_OBRA,
  ARMADO_PLANOS,
  COLUMNA_CURSO,
  mecanismo,
  PORTICO_CURSO,
  revisarNudo,
  VIGA_CURSO,
  COEF_NUDO,
  type ConfinamientoNudo,
  type ResultadoNudo,
  type ArmadoViga,
  type Portico,
  type Viga,
} from "../../engine/marcos";
import type { SeccionColumna } from "../../engine/columna";
import { AREA_VARILLA } from "../../engine/tipos";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import CampoNumero from "../../components/CampoNumero";

const Num = CampoNumero;
const VARILLAS = Object.keys(AREA_VARILLA).map(Number);

/** Cantidad de varillas: se puede borrar y reescribir; solo aplica enteros de 2 a 10. */
function Cantidad({ valor, onCambio, etiqueta }: { valor: number; onCambio: (v: number) => void; etiqueta: string }) {
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <input type="number" min={2} max={10} value={texto ?? valor} aria-label={etiqueta}
      onChange={(e) => {
        setTexto(e.target.value);
        const v = Number(e.target.value);
        if (e.target.value.trim() !== "" && Number.isInteger(v) && v >= 2 && v <= 10) onCambio(v);
      }}
      onBlur={() => setTexto(null)} />
  );
}

function ListaRequisitos({ r }: { r: ResultadoNudo }) {
  return (
    <ul className="lista-requisitos compacta">
      {r.requisitos.map((q) => (
        <li key={q.id} className={q.cumple ? "cumple" : "no-cumple"}>
          <span className="icono" aria-hidden>{q.cumple ? "✓" : "✗"}</span>
          <div><p>{q.texto}</p><p className="detalle">{q.detalle}</p></div>
          <span className="articulo">ACI 318-19 · {q.articulo}</span>
        </li>
      ))}
    </ul>
  );
}

function EditorArmado({ titulo, a, onCambio }: { titulo: string; a: ArmadoViga; onCambio: (a: ArmadoViga) => void }) {
  const sel = (valor: number, cambio: (v: number) => void) => (
    <select value={valor} onChange={(e) => cambio(Number(e.target.value))}>
      {VARILLAS.map((v) => <option key={v} value={v}>No. {v}</option>)}
    </select>
  );
  const cant = (valor: number, cambio: (v: number) => void, etiqueta: string) => <Cantidad valor={valor} onCambio={cambio} etiqueta={etiqueta} />;
  return (
    <div className="editor-armado">
      <h4>{titulo}</h4>
      <div className="fila-armado"><span>Arriba</span>{cant(a.nSup, (v) => onCambio({ ...a, nSup: v }), "Varillas arriba")}{sel(a.vSup, (v) => onCambio({ ...a, vSup: v }))}</div>
      <div className="fila-armado"><span>Abajo</span>{cant(a.nInf, (v) => onCambio({ ...a, nInf: v }), "Varillas abajo")}{sel(a.vInf, (v) => onCambio({ ...a, vInf: v }))}</div>
    </div>
  );
}

/** Pórtico con las rótulas del mecanismo que gobierna. */
function DibujoPortico({ p, tipo, titulo }: { p: Portico; tipo: "vigas" | "piso"; titulo: string }) {
  const W = 260, H = 230, x0 = 40, y0 = 20, ancho = 190, alto = 180;
  const bw = ancho / p.vanos, sh = alto / p.pisos;
  const X = (u: number) => x0 + u * bw, Y = (v: number) => y0 + alto - v * sh;
  const rot: [number, number][] = [];
  if (tipo === "vigas") {
    for (let v = 1; v <= p.pisos; v++) for (let u = 0; u < p.vanos; u++) rot.push([X(u) + 10, Y(v)], [X(u + 1) - 10, Y(v)]);
    for (let u = 0; u <= p.vanos; u++) rot.push([X(u), Y(0) - 8]);
  } else for (let u = 0; u <= p.vanos; u++) rot.push([X(u), Y(0) - 8], [X(u), Y(1) + 10]);
  return (
    <figure className="portico">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}: ${rot.length} rótulas`}>
        <line x1={x0 - 20} x2={x0 + ancho + 20} y1={Y(0)} y2={Y(0)} stroke="#2E3A46" strokeWidth={4} />
        {Array.from({ length: p.pisos }, (_, k) => <line key={"v" + k} x1={X(0)} x2={X(p.vanos)} y1={Y(k + 1)} y2={Y(k + 1)} stroke="#5B6B7A" strokeWidth={5} />)}
        {Array.from({ length: p.vanos + 1 }, (_, u) =>
          Array.from({ length: p.pisos }, (_, v) => (
            <line key={`c${u}-${v}`} x1={X(u)} x2={X(u)} y1={Y(v)} y2={Y(v + 1)} stroke={tipo === "piso" && v === 0 ? "#C0392B" : "#5B6B7A"} strokeWidth={5} />
          )),
        )}
        {rot.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={6} fill={tipo === "vigas" ? "#2E8B57" : "#C0392B"} stroke="#fff" strokeWidth={1.5} />)}
      </svg>
      <figcaption>{titulo}</figcaption>
    </figure>
  );
}

export default function SimuladorMarco() {
  const [viga, setViga] = useState<Viga>(VIGA_CURSO);
  const [planos, setPlanos] = useState<ArmadoViga>(ARMADO_PLANOS);
  const [obra, setObra] = useState<ArmadoViga>(ARMADO_OBRA);
  const [col, setCol] = useState<SeccionColumna>(COLUMNA_CURSO);
  const [P, setP] = useState(80);
  const [tipo, setTipo] = useState<"interior" | "exterior">("interior");
  const [portico, setPortico] = useState<Portico>(PORTICO_CURSO);
  const [PArriba, setPArriba] = useState(80);
  const [conf, setConf] = useState<ConfinamientoNudo>("cuatro");
  const [wu, setWu] = useState(0);

  const op = { PArriba, hPiso: portico.alturaPiso, confinamiento: conf, wu };
  const rp = revisarNudo(viga, planos, col, P, tipo, op);
  const ro = revisarNudo(viga, obra, col, P, tipo, op);
  const esCurso =
    JSON.stringify([viga, planos, obra, col, P, PArriba, tipo, conf, wu, portico]) ===
    JSON.stringify([VIGA_CURSO, ARMADO_PLANOS, ARMADO_OBRA, COLUMNA_CURSO, 80, 80, "interior", "cuatro", 0, PORTICO_CURSO]);
  const nBarrasCol = 2 * col.barrasPorCara + 2 * col.barrasIntermedias;
  const enlaceDia1 = `/dia/1?h=refuerzo&marco=especial&b=${col.b}&h=${col.h}&fc=${col.fc}&nBarras=${nBarrasCol}&varilla=${col.varilla}&lu=${Math.round((portico.alturaPiso - viga.h / 100) * 100)}`;
  const mp = mecanismo(portico, rp.MnSup + rp.MnInf, rp.Mnc);
  const mo = mecanismo(portico, ro.MnSup + ro.MnInf, ro.Mnc);
  const pct = (a: number, b: number) => `${b >= a ? "+" : "−"}${Math.abs(Math.round((b / a - 1) * 100))} %`;
  const casos = [
    { titulo: "Según planos", r: rp, m: mp },
    { titulo: "Lo colocado en obra", r: ro, m: mo },
  ];

  return (
    <div className="simulador">
      <div className="panel-controles">
        <button className={`btn-sec ${esCurso ? "activo" : ""}`} aria-pressed={esCurso} onClick={() => { setViga(VIGA_CURSO); setPlanos(ARMADO_PLANOS); setObra(ARMADO_OBRA); setCol(COLUMNA_CURSO); setP(80); setPArriba(80); setTipo("interior"); setConf("cuatro"); setWu(0); setPortico(PORTICO_CURSO); }}>
          Caso del curso (No. 5 → No. 6)
        </button>
        <h3>Acero de las vigas</h3>
        <EditorArmado titulo="Según planos" a={planos} onCambio={setPlanos} />
        <EditorArmado titulo="Colocado en obra" a={obra} onCambio={setObra} />
        <Num etiqueta="Acero de losa sobre la viga" valor={viga.acerosLosa} min={0} max={15} paso={0.5} unidad="cm²" onCambio={(v) => setViga({ ...viga, acerosLosa: v })} />
        <p className="ayuda">Con losa colada junto con la viga, su acero dentro del ancho efectivo también trabaja (18.7.3.2). Dejarlo en 0 hace ver la viga más débil de lo que es: del lado inseguro.</p>
        <h3>Viga</h3>
        <Num etiqueta="Ancho" valor={viga.b} min={20} max={60} paso={5} unidad="cm" onCambio={(v) => setViga({ ...viga, b: v })} />
        <Num etiqueta="Peralte" valor={viga.h} min={30} max={100} paso={5} unidad="cm" onCambio={(v) => setViga({ ...viga, h: v })} />
        <Num etiqueta="Luz libre" valor={viga.luzLibre} min={2} max={10} paso={0.05} unidad="m" onCambio={(v) => setViga({ ...viga, luzLibre: v })} />
        <Num etiqueta="Carga de gravedad wu" valor={wu} min={0} max={10} paso={0.1} unidad="t/m" onCambio={setWu} />
        <h3>Columnas del nudo</h3>
        <Num etiqueta="Lado de la columna" valor={col.h} min={25} max={80} paso={5} unidad="cm" onCambio={(v) => setCol({ ...col, b: v, h: v })} />
        <label className="campo">
          <span>Varilla de columna</span>
          <select value={col.varilla} onChange={(e) => setCol({ ...col, varilla: Number(e.target.value) })}>
            {VARILLAS.map((v) => <option key={v} value={v}>No. {v}</option>)}
          </select>
        </label>
        <Num etiqueta="Varillas por cara" valor={col.barrasPorCara} min={2} max={6} paso={1} onCambio={(v) => setCol({ ...col, barrasPorCara: v })} />
        <Num etiqueta="Intermedias por lado" valor={col.barrasIntermedias} min={0} max={4} paso={1} onCambio={(v) => setCol({ ...col, barrasIntermedias: v })} />
        <Num etiqueta="Carga axial, columna de abajo" valor={P} min={0} max={400} paso={5} unidad="t" onCambio={setP} />
        <Num etiqueta="Carga axial, columna de arriba" valor={PArriba} min={0} max={400} paso={5} unidad="t" onCambio={setPArriba} />
        <label className="campo">
          <span>Tipo de nudo</span>
          <select value={tipo} onChange={(e) => setTipo(e.target.value as "interior" | "exterior")}>
            <option value="interior">Interior (dos vigas)</option>
            <option value="exterior">Exterior (una viga)</option>
          </select>
        </label>
        <label className="campo">
          <span>Confinamiento del nudo</span>
          <select value={conf} onChange={(e) => setConf(e.target.value as ConfinamientoNudo)}>
            {(Object.keys(COEF_NUDO) as ConfinamientoNudo[]).map((k) => <option key={k} value={k}>{COEF_NUDO[k].texto}</option>)}
          </select>
        </label>
        <Link className="boton btn-sec" to={enlaceDia1}>Revisar el refuerzo de esta columna (Día 1)</Link>
        <h3>Pórtico</h3>
        <Num etiqueta="Niveles" valor={portico.pisos} min={1} max={8} paso={1} onCambio={(v) => setPortico({ ...portico, pisos: v })} />
        <Num etiqueta="Vanos" valor={portico.vanos} min={1} max={5} paso={1} onCambio={(v) => setPortico({ ...portico, vanos: v })} />
        <Num etiqueta="Altura de piso" valor={portico.alturaPiso} min={2.5} max={5} paso={0.1} unidad="m" onCambio={(v) => setPortico({ ...portico, alturaPiso: v })} />
        <Num etiqueta="Giro plástico por rótula" valor={portico.giroPlastico} min={0.005} max={0.05} paso={0.005} unidad="rad" onCambio={(v) => setPortico({ ...portico, giroPlastico: v })} />
      </div>

      <div className="panel-resultados">
        <h3>Columna fuerte – viga débil en el nudo</h3>
        <div className="direcciones">
          {casos.map((c) => (
            <div key={c.titulo} className={`tarjeta-dir ${c.r.cumple ? "clase-regular" : "clase-extrema"}`}>
              <h4>{c.titulo}</h4>
              <p className="relacion"><b>{c.r.relacion.toFixed(2)}</b> ΣMnc / ΣMnb <span className="chip">{c.r.cumple ? "Cumple (≥ 1.2)" : c.r.relacion < 1 ? "Columna más débil" : "No cumple"}</span></p>
              <p className="ayuda">Columnas {c.r.sumaColumnas.toFixed(1)} t·m (abajo {c.r.Mnc.toFixed(1)}, arriba {c.r.MncArriba.toFixed(1)}) · vigas {c.r.sumaVigas.toFixed(1)} t·m (arriba {c.r.MnSup.toFixed(1)}, abajo {c.r.MnInf.toFixed(1)})</p>
            </div>
          ))}
        </div>
        <EtiquetaCalculo info={rp.ref} />

        <div className="datos">
          <div className="dato"><b>{pct(rp.sumaVigas, ro.sumaVigas)}</b><span>momento que resisten las vigas</span></div>
          <div className={`dato ${ro.corteSismico > rp.corteSismico * 1.05 ? "mal" : ""}`}><b>{pct(rp.corteSismico, ro.corteSismico)}</b><span>corte de diseño en la viga ({rp.corteDiseno.toFixed(1)} → {ro.corteDiseno.toFixed(1)} t{wu > 0 ? ", con gravedad" : ", sin gravedad"})</span></div>
          <div className={`dato ${ro.fuerzaNudo > rp.fuerzaNudo * 1.05 ? "mal" : ""}`}><b>{pct(rp.fuerzaNudo, ro.fuerzaNudo)}</b><span>fuerza que entra al nudo ({rp.fuerzaNudo.toFixed(0)} → {ro.fuerzaNudo.toFixed(0)} t)</span></div>
        </div>
        <h3>Detalles del nudo y de la viga</h3>
        <div className="direcciones">
          {casos.map((c) => (
            <div key={c.titulo}>
              <h4>{c.titulo}</h4>
              <ListaRequisitos r={c.r} />
            </div>
          ))}
        </div>
        <p className="nota">Estribos y nudo se diseñaron para la viga de los planos: si la viga resiste más, reciben más fuerza que la prevista.</p>

        <h3>Mecanismo de colapso del pórtico</h3>
        <div className="porticos">
          {casos.map((c) => (
            <DibujoPortico key={c.titulo} p={portico} tipo={c.m.gobierna} titulo={`${c.titulo}: ${c.m.gobierna === "vigas" ? "rótulas en vigas" : "piso blando"}`} />
          ))}
        </div>
        <table className="tabla-modos">
          <thead><tr><th /><th>Cortante de colapso</th><th>Desplazamiento del techo</th><th>Rótulas</th></tr></thead>
          <tbody>
            {casos.map((c) => (
              <tr key={c.titulo}>
                <td><b>{c.titulo}</b></td>
                <td>{c.m.cortanteColapso.toFixed(1)} t</td>
                <td className={c.m.gobierna === "piso" ? "mal" : "ok"}>{(c.m.desplazamientoUltimo * 100).toFixed(1)} cm</td>
                <td>{c.m.rotulas}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <EtiquetaCalculo info={mp.ref} />
        <p className="nota">Desplazamiento del techo hasta el colapso con un giro plástico de {portico.giroPlastico} rad por rótula. Con piso blando, todo el giro se concentra en el primer nivel.</p>
      </div>
    </div>
  );
}
