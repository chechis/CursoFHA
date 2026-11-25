import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { DIAS } from "../modules/registro";
import { guardar, listar, nuevaInspeccion, type Inspeccion } from "../store/inspecciones";
import { useModo } from "../modo";

export default function Inicio() {
  const { modo } = useModo();
  const nav = useNavigate();
  const [recientes, setRecientes] = useState<Inspeccion[]>([]);
  useEffect(() => {
    listar().then((l) => setRecientes(l.slice(0, 3)));
  }, []);

  const iniciar = async (dia: number) => {
    const i = await guardar(nuevaInspeccion(dia));
    nav(`/inspeccion/${i.id}`);
  };

  return (
    <div className="inicio">
      <section className="intro">
        <h1>{modo === "clase" ? "Curso de Supervisión Estructural Avanzada" : "¿Qué vas a revisar hoy?"}</h1>
        <p>
          {modo === "clase"
            ? "Cinco errores de obra, cinco simuladores. Mueve los datos y discute con el grupo: ¿qué pasaría si…?"
            : "Elige el tema, sigue el asistente de decisión y llena la lista de verificación. El reporte sale en PDF para la bitácora."}
        </p>
      </section>

      <div className="dias">
        {DIAS.map((d) => (
          <article key={d.n} className="tarjeta-dia">
            <p className="num">Día {d.n}</p>
            <h2>{d.titulo}</h2>
            <p className="tema">{d.tema}</p>
            <p>{d.resumen}</p>
            {d.pendientes.length > 0 && <p className="pendiente">Simulador en construcción · asistente y checklist listos</p>}
            <div className="acciones">
              <Link className="boton" to={`/dia/${d.n}`}>{modo === "clase" ? "Abrir en clase" : "Ver herramientas"}</Link>
              <button className="btn-sec" onClick={() => iniciar(d.n)}>Nueva inspección</button>
            </div>
          </article>
        ))}
      </div>

      {recientes.length > 0 && (
        <section>
          <h2>Inspecciones recientes</h2>
          <ul className="lista-insp">
            {recientes.map((i) => (
              <li key={i.id}>
                <Link to={`/inspeccion/${i.id}`}>
                  <b>{i.obra || "Obra sin nombre"}</b> · Día {i.dia} · {i.elemento || "sin elemento"}
                  <small>{new Date(i.actualizada).toLocaleString("es-GT")}</small>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
