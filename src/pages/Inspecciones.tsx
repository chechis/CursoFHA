import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listar, type Inspeccion } from "../store/inspecciones";
import ListaInspecciones from "../components/ListaInspecciones";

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
      {lista && lista.length > 0 && (
        <ListaInspecciones conTema inspecciones={lista} onBorrada={(id) => setLista(lista.filter((i) => i.id !== id))} />
      )}
    </div>
  );
}
