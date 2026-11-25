import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { obtenerDia } from "../modules/registro";
import Asistente, { type PasoRecorrido } from "../components/Asistente";
import { guardar, nuevaInspeccion } from "../store/inspecciones";

export default function Dia() {
  const { n } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const dia = obtenerDia(Number(n));
  const [recorrido, setRecorrido] = useState<PasoRecorrido[]>([]);
  if (!dia) return <p>Día no encontrado. <Link to="/">Volver</Link></p>;

  const pestanas = [
    ...dia.herramientas.map((h) => ({ id: h.id, nombre: h.nombre })),
    ...(dia.asistenteEnPestana === false ? [] : [{ id: "asistente", nombre: "Asistente de decisión" }]),
    { id: "checklist", nombre: "Qué revisar en obra" },
  ];
  // si el enlace apunta a una pestaña que ya no existe, abrir la primera
  const pedida = params.get("h");
  const activa = pestanas.some((p) => p.id === pedida) ? pedida! : pestanas[0].id;
  const herramienta = dia.herramientas.find((h) => h.id === activa);

  return (
    <div className="dia">
      <header className="dia-cab">
        <p className="num">Día {dia.n} · {dia.fecha} · {dia.software}</p>
        <h1>{dia.titulo}</h1>
        <p className="tema">{dia.tema}</p>
      </header>

      <div className="pestanas" role="tablist">
        {pestanas.map((p) => (
          <button key={p.id} role="tab" aria-selected={p.id === activa} className={p.id === activa ? "activa" : ""} onClick={() => setParams({ h: p.id })}>
            {p.nombre}
          </button>
        ))}
      </div>

      <section className="contenido-pestana">
        {herramienta && <herramienta.componente />}
        {activa === "asistente" && (
          <Asistente arbol={dia.arbol} recorrido={recorrido} onCambio={setRecorrido} onAbrirHerramienta={(id) => setParams({ h: id })} />
        )}
        {activa === "checklist" && (
          <div>
            <ul className="checklist-lectura">
              {dia.checklist.map((c) => (
                <li key={c.id}><b>{c.titulo}:</b> {c.descripcion}</li>
              ))}
            </ul>
            <button onClick={async () => nav(`/inspeccion/${(await guardar(nuevaInspeccion(dia.n))).id}`)}>Iniciar una inspección con esta lista</button>
          </div>
        )}
      </section>

      {dia.pendientes.length > 0 && (
        <aside className="pendientes">
          <h3>Simuladores en construcción</h3>
          <ul>{dia.pendientes.map((p) => <li key={p}>{p}</li>)}</ul>
        </aside>
      )}
      <p className="conclusion">«{dia.conclusion}»</p>
    </div>
  );
}
