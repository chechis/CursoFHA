import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { MARCOS, revisarRefuerzo, type DatosColumna, type Requisito, type TipoMarco } from "../../engine/refuerzoColumna";
import { AREA_VARILLA } from "../../engine/tipos";
import EtiquetaCalculo from "../../components/EtiquetaCalculo";
import { useModo } from "../../modo";

type Clave = keyof DatosColumna;

const CASO_CURSO: DatosColumna = {
  b: 40, h: 40, lu: 270, fc: 280, fy: 4200, fyt: 4200, recubrimiento: 4, Pu: 215,
  nBarras: 8, varilla: 6, sepLibre: 12.2, distSinSoporte: 0, traslapeCentral: true,
  estribo: 3, gancho: 135, extGancho: 7.5, s: 15, lo: 50, so: 10, primerEstribo: 5, hx: 15, ramasB: 3, ramasH: 3,
};

const VARILLAS = Object.keys(AREA_VARILLA).map(Number);

function Num(props: { etiqueta: string; unidad?: string; ayuda?: string; valor?: number; onCambio: (v: number | undefined) => void }) {
  const { etiqueta, unidad, ayuda, valor, onCambio } = props;
  return (
    <label className="casilla">
      <span>{etiqueta}{unidad && <small> ({unidad})</small>}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        value={valor ?? ""}
        onChange={(e) => {
          const t = e.target.value.trim();
          const v = Number(t.replace(",", "."));
          onCambio(t === "" || !Number.isFinite(v) || v < 0 ? undefined : v);
        }}
      />
      {ayuda && <em>{ayuda}</em>}
    </label>
  );
}

function Opcion<T extends string | number | boolean>(props: { etiqueta: string; valor?: T; opciones: { v: T; t: string }[]; onCambio: (v: T | undefined) => void; ayuda?: string }) {
  const { etiqueta, valor, opciones, onCambio, ayuda } = props;
  const i = opciones.findIndex((o) => o.v === valor);
  return (
    <label className="casilla">
      <span>{etiqueta}</span>
      <select value={i} onChange={(e) => onCambio(Number(e.target.value) < 0 ? undefined : opciones[Number(e.target.value)].v)}>
        <option value={-1}>—</option>
        {opciones.map((o, k) => <option key={k} value={k}>{o.t}</option>)}
      </select>
      {ayuda && <em>{ayuda}</em>}
    </label>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="grupo-casillas">
      <legend>{titulo}</legend>
      <div className="rejilla-casillas">{children}</div>
    </fieldset>
  );
}

const ICONO: Record<Requisito["estado"], string> = { cumple: "✓", "no-cumple": "✗", pendiente: "…" };

export default function RefuerzoColumna() {
  const { modo } = useModo();
  // datos que pueden llegar desde otros días: ?lu=230 (Día 2) o la columna completa (Día 4)
  const [params] = useSearchParams();
  const [marco, setMarco] = useState<TipoMarco>(() => (MARCOS.some((m) => m.id === params.get("marco")) ? (params.get("marco") as TipoMarco) : "especial"));
  const [d, setD] = useState<DatosColumna>(() => {
    const ini: DatosColumna = {};
    for (const k of ["lu", "b", "h", "fc", "nBarras", "varilla"] as const) {
      const v = Number(params.get(k));
      if (v > 0) ini[k] = v;
    }
    return ini;
  });
  const set = (k: Clave) => (v: DatosColumna[Clave] | undefined) => setD((x) => ({ ...x, [k]: v }));

  const sismico = marco !== "ordinario";
  const especial = marco === "especial";
  const reqs = revisarRefuerzo(marco, d);
  const cuenta = { cumple: 0, "no-cumple": 0, pendiente: 0 };
  reqs.forEach((r) => cuenta[r.estado]++);
  const grupos = [...new Set(reqs.map((r) => r.grupo))];
  const varillas = VARILLAS.map((n) => ({ v: n, t: `No. ${n}` }));

  return (
    <div className="refuerzo">
      <div className="selector-marco" role="radiogroup" aria-label="Tipo de marco">
        {MARCOS.map((m) => (
          <button key={m.id} role="radio" aria-checked={marco === m.id} className={marco === m.id ? "activo" : ""} onClick={() => setMarco(m.id)}>
            <b>{m.nombre}</b>
            <small>{m.capitulo}</small>
          </button>
        ))}
      </div>

      <div className="refuerzo-cuerpo">
        <div className="refuerzo-datos">
          <div className="acciones">
            {modo === "clase" && <button className="btn-sec" onClick={() => setD(CASO_CURSO)}>Cargar la columna del curso</button>}
            <button className="btn-sec" onClick={() => setD({})}>Limpiar casillas</button>
          </div>

          <Grupo titulo="Sección y materiales">
            <Num etiqueta="Lado b" unidad="cm" valor={d.b} onCambio={set("b")} />
            <Num etiqueta="Lado h" unidad="cm" valor={d.h} onCambio={set("h")} />
            {sismico && <Num etiqueta="Altura libre lu" unidad="cm" valor={d.lu} onCambio={set("lu")} />}
            <Num etiqueta="f'c" unidad="kg/cm²" valor={d.fc} onCambio={set("fc")} />
            {sismico && <Num etiqueta="fy longitudinal" unidad="kg/cm²" valor={d.fy} onCambio={set("fy")} ayuda="> 4200: límites de grado 80" />}
            {especial && <Num etiqueta="fyt estribos" unidad="kg/cm²" valor={d.fyt} onCambio={set("fyt")} />}
            <Num etiqueta="Recubrimiento libre" unidad="cm" valor={d.recubrimiento} onCambio={set("recubrimiento")} ayuda="Del borde al estribo" />
            {especial && <Num etiqueta="Pu (carga axial mayorada)" unidad="t" valor={d.Pu} onCambio={set("Pu")} ayuda="Del cálculo; define si Pu > 0.3 Ag f'c" />}
          </Grupo>

          <Grupo titulo="Refuerzo longitudinal">
            <Num etiqueta="Número de varillas" valor={d.nBarras} onCambio={set("nBarras")} />
            <Opcion etiqueta="Varilla" valor={d.varilla} opciones={varillas} onCambio={set("varilla")} />
            <Num etiqueta="Separación libre mínima" unidad="cm" valor={d.sepLibre} onCambio={set("sepLibre")} ayuda="Entre varillas vecinas" />
            {especial && (
              <Opcion etiqueta="Ubicación de traslapes" valor={d.traslapeCentral} onCambio={set("traslapeCentral")}
                opciones={[{ v: true, t: "Mitad central de la altura" }, { v: false, t: "Extremos o nudo" }]} />
            )}
          </Grupo>

          <Grupo titulo="Refuerzo transversal">
            <Opcion etiqueta="Estribo" valor={d.estribo} opciones={varillas} onCambio={set("estribo")} />
            <Opcion etiqueta="Gancho" valor={d.gancho} opciones={[{ v: 135 as const, t: "135°" }, { v: 90 as const, t: "90°" }]} onCambio={set("gancho")} />
            <Num etiqueta="Extensión del gancho" unidad="cm" valor={d.extGancho} onCambio={set("extGancho")} />
            <Num etiqueta="Varilla sin soporte más alejada" unidad="cm" valor={d.distSinSoporte} onCambio={set("distSinSoporte")} ayuda="Distancia libre a una varilla sostenida (0 si todas lo están)" />
            {sismico && <Num etiqueta="Zona confinada lo" unidad="cm" valor={d.lo} onCambio={set("lo")} ayuda="Medida desde la cara del nudo" />}
            {sismico && <Num etiqueta="Separación en lo, so" unidad="cm" valor={d.so} onCambio={set("so")} />}
            {marco === "intermedio" && <Num etiqueta="Primer estribo" unidad="cm" valor={d.primerEstribo} onCambio={set("primerEstribo")} ayuda="Desde la cara del nudo" />}
            <Num etiqueta={sismico ? "Separación fuera de lo, s" : "Separación de estribos, s"} unidad="cm" valor={d.s} onCambio={set("s")} />
            {especial && <Num etiqueta="hx" unidad="cm" valor={d.hx} onCambio={set("hx")} ayuda="Máx. separación c. a c. entre varillas sostenidas" />}
            {especial && <Num etiqueta="Ramas paralelas a b" valor={d.ramasB} onCambio={set("ramasB")} ayuda="Estribo + grapas en esa dirección" />}
            {especial && <Num etiqueta="Ramas paralelas a h" valor={d.ramasH} onCambio={set("ramasH")} />}
          </Grupo>
        </div>

        <div className="refuerzo-resultados" aria-live="polite">
          <div className="resumen-revision">
            <span className="r-mal">{cuenta["no-cumple"]} no cumplen</span>
            <span className="r-ok">{cuenta.cumple} cumplen</span>
            <span className="r-pend">{cuenta.pendiente} pendientes</span>
          </div>
          {grupos.map((g) => (
            <section key={g}>
              <h3>{g}</h3>
              <ul className="lista-requisitos">
                {reqs.filter((r) => r.grupo === g).map((r) => (
                  <li key={r.id} className={r.estado}>
                    <span className="icono" aria-hidden>{ICONO[r.estado]}</span>
                    <div>
                      <p>{r.texto}</p>
                      {r.detalle && <p className="detalle">{r.detalle}</p>}
                      {r.estado === "pendiente" && <p className="detalle">Faltan datos</p>}
                    </div>
                    <span className="articulo">ACI 318-19 · {r.articulo}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <EtiquetaCalculo info={{ etiqueta: "normativa", fuente: "ACI 318-19, cap. 10, 18 y 25" }} />
          <p className="nota">
            No revisa longitudes de traslape ni de desarrollo, cortante (Ve) ni nudos: eso lo verifica el calculista. Usa medidas de obra y el plano estructural aprobado.
          </p>
        </div>
      </div>
    </div>
  );
}
