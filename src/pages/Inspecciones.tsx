import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listar, type Inspeccion } from "../store/inspecciones";
import { obtenerDia } from "../modules/registro";

export default function Inspecciones() {
  const [lista, setLista] = useState<Inspeccion[] | null>(null);
  useEffect(() => {
    listar().then(setLista);
  }, []);

  return (
    <div>
      <h1>Inspecciones guardadas</h1>
      <p className="ayuda">Se guardan solo en este dispositivo. Descarga el PDF de cada una para respaldarla.</p>
      {lista === null && <p>Cargando…</p>}
      {lista?.length === 0 && <p>Aún no hay inspecciones. <Link to="/">Inicia una desde la portada.</Link></p>}
      <ul className="lista-insp">
        {lista?.map((i) => (
          <li key={i.id}>
            <Link to={`/inspeccion/${i.id}`}>
              <b>{i.obra || "Obra sin nombre"}</b> · Día {i.dia}: {obtenerDia(i.dia)?.tema} · {i.elemento || "sin elemento"}
              <small>{new Date(i.actualizada).toLocaleString("es-GT")}</small>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
