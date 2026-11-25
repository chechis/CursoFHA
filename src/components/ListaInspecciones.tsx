import { useState } from "react";
import { Link } from "react-router-dom";
import { borrar, type Inspeccion } from "../store/inspecciones";
import { obtenerDia } from "../modules/registro";
import ConfirmarDialogo from "./ConfirmarDialogo";

interface Props {
  inspecciones: Inspeccion[];
  /** Se llama después de borrar, para que la página recargue su lista. */
  onBorrada: (id: string) => void;
  /** Mostrar el tema del día junto al número (lista completa) o solo el número (portada). */
  conTema?: boolean;
}

export default function ListaInspecciones({ inspecciones, onBorrada, conTema = false }: Props) {
  const [porBorrar, setPorBorrar] = useState<Inspeccion | null>(null);

  const confirmar = async () => {
    if (!porBorrar) return;
    const id = porBorrar.id;
    setPorBorrar(null);
    await borrar(id);
    onBorrada(id);
  };

  return (
    <>
      <ul className="lista-insp">
        {inspecciones.map((i) => (
          <li key={i.id}>
            <Link to={`/inspeccion/${i.id}`} className="lista-insp-datos">
              <b>{i.obra || "Obra sin nombre"}</b> · Día {i.dia}{conTema ? `: ${obtenerDia(i.dia)?.tema ?? ""}` : ""} · {i.elemento || "sin elemento"}
              <small>{new Date(i.actualizada).toLocaleString("es-GT")}</small>
            </Link>
            <div className="lista-insp-acciones">
              <Link className="boton btn-sec btn-chico" to={`/inspeccion/${i.id}`} aria-label={`Editar ${i.obra || "obra sin nombre"}`}>Editar</Link>
              <button className="btn-peligro btn-chico" onClick={() => setPorBorrar(i)} aria-label={`Borrar ${i.obra || "obra sin nombre"}`}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmarDialogo
        abierto={porBorrar !== null}
        titulo="¿Borrar esta inspección?"
        mensaje={
          porBorrar && (
            <>
              <p>
                <b>{porBorrar.obra || "Obra sin nombre"}</b> · Día {porBorrar.dia} · {porBorrar.elemento || "sin elemento"}
                <br />
                <small>{new Date(porBorrar.actualizada).toLocaleString("es-GT")}</small>
              </p>
              <p>Se borrará de este dispositivo con su checklist, fotos y notas. No se puede deshacer.</p>
            </>
          )
        }
        onConfirmar={confirmar}
        onCancelar={() => setPorBorrar(null)}
      />
    </>
  );
}
