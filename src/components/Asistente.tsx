import type { ArbolDecision } from "../modules/tipos";

export interface PasoRecorrido {
  nodo: string;
  respuesta?: "si" | "no";
}

interface Props {
  arbol: ArbolDecision;
  recorrido: PasoRecorrido[];
  onCambio: (r: PasoRecorrido[]) => void;
  onAbrirHerramienta?: (id: string) => void;
}

/** Recorre un árbol de decisión pregunta por pregunta y guarda el camino tomado. */
export default function Asistente({ arbol, recorrido, onCambio, onAbrirHerramienta }: Props) {
  const camino = recorrido.length ? recorrido : [{ nodo: arbol.inicio }];
  const actualId = camino[camino.length - 1].nodo;
  const actual = arbol.nodos[actualId];

  const avanzar = (respuesta: "si" | "no" | undefined, siguiente?: string) => {
    if (!siguiente) return;
    const previos = camino.slice(0, -1);
    onCambio([...previos, { nodo: actualId, respuesta }, { nodo: siguiente }]);
  };
  const atras = () => onCambio(camino.length > 1 ? [...camino.slice(0, -2), { nodo: camino[camino.length - 2].nodo }] : []);

  return (
    <div className="asistente">
      <ol className="recorrido">
        {camino.slice(0, -1).map((p, i) => {
          const n = arbol.nodos[p.nodo];
          return (
            <li key={i}>
              <span>{n.texto}</span>
              {p.respuesta && <b className={p.respuesta === "si" ? "resp-si" : "resp-no"}>{p.respuesta === "si" ? "Sí" : "No"}</b>}
            </li>
          );
        })}
      </ol>

      <div className={`nodo nodo-${actual.tipo} ${actual.gravedad ? "grav-" + actual.gravedad : ""}`}>
        <p className="nodo-tipo">{actual.tipo === "pregunta" ? "Pregunta" : actual.tipo === "accion" ? "Acción" : "Decisión"}</p>
        <p className="nodo-texto">{actual.texto}</p>
        {actual.ayuda && <p className="nodo-ayuda">{actual.ayuda}</p>}
        {actual.herramienta && onAbrirHerramienta && (
          <button className="btn-sec" onClick={() => onAbrirHerramienta(actual.herramienta!)}>Abrir la herramienta para contestar</button>
        )}
        <div className="acciones">
          {actual.tipo === "pregunta" && (
            <>
              <button className="btn-si" onClick={() => avanzar("si", actual.si)}>Sí</button>
              <button className="btn-no" onClick={() => avanzar("no", actual.no)}>No</button>
            </>
          )}
          {actual.tipo === "accion" && <button onClick={() => avanzar(undefined, actual.siguiente)}>Hecho, continuar</button>}
          {camino.length > 1 && <button className="btn-sec" onClick={atras}>Atrás</button>}
          {camino.length > 1 && <button className="btn-sec" onClick={() => onCambio([])}>Reiniciar</button>}
        </div>
      </div>
    </div>
  );
}

/** Texto plano del recorrido, para el reporte. */
export function recorridoTexto(arbol: ArbolDecision, recorrido: PasoRecorrido[]): string[] {
  return recorrido.map((p) => {
    const n = arbol.nodos[p.nodo];
    const r = p.respuesta ? ` → ${p.respuesta === "si" ? "Sí" : "No"}` : "";
    const pref = n.tipo === "pregunta" ? "¿?" : n.tipo === "accion" ? "▸" : "■";
    return `${pref} ${n.texto}${r}`;
  });
}
