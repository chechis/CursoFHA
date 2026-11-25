import type { Referencia } from "../engine/tipos";

export default function EtiquetaCalculo({ info }: { info: Referencia }) {
  return (
    <span className={`etiqueta etiqueta-${info.etiqueta}`} title={info.fuente}>
      {info.etiqueta === "normativa" ? "Verificación normativa" : "Didáctico"} · {info.fuente}
    </span>
  );
}
