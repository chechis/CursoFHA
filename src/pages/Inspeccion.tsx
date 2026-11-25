import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { borrar, guardar, obtener, type Inspeccion } from "../store/inspecciones";
import { obtenerDia } from "../modules/registro";
import Asistente from "../components/Asistente";
import Checklist from "../components/Checklist";
import ConfirmarDialogo from "../components/ConfirmarDialogo";

export default function InspeccionPagina() {
  const { id } = useParams();
  const nav = useNavigate();
  const [insp, setInsp] = useState<Inspeccion | null>(null);
  const [estado, setEstado] = useState("");
  const [confirmando, setConfirmando] = useState(false);
  const temporizador = useRef<number>(undefined);

  useEffect(() => {
    if (id) obtener(id).then((i) => setInsp(i ?? null));
  }, [id]);

  // guardado automático, medio segundo después del último cambio
  const cambiar = (c: Partial<Inspeccion>) => {
    if (!insp) return;
    const nueva = { ...insp, ...c };
    setInsp(nueva);
    setEstado("Guardando…");
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(async () => {
      await guardar(nueva);
      setEstado("Guardado en este dispositivo");
    }, 500);
  };

  if (!insp) return <p>Cargando… <Link to="/inspecciones">Ver inspecciones</Link></p>;
  const dia = obtenerDia(insp.dia)!;
  const revisados = dia.checklist.filter((c) => insp.checklist[c.id]?.estado).length;

  return (
    <div className="inspeccion">
      <header className="dia-cab">
        <p className="num">Inspección · Día {dia.n}: {dia.tema}</p>
        <h1>{insp.obra || "Nueva inspección"}</h1>
        <p className="estado-guardado" aria-live="polite">{estado}</p>
      </header>

      <section className="tarjeta datos-generales">
        <h2>Datos de la visita</h2>
        <div className="rejilla-campos">
          <label>Obra<input value={insp.obra} onChange={(e) => cambiar({ obra: e.target.value })} /></label>
          <label>Ubicación<input value={insp.ubicacion} onChange={(e) => cambiar({ ubicacion: e.target.value })} /></label>
          <label>Elemento revisado<input value={insp.elemento} placeholder="Ej.: columnas eje B, nivel 1" onChange={(e) => cambiar({ elemento: e.target.value })} /></label>
          <label>Inspector<input value={insp.inspector} onChange={(e) => cambiar({ inspector: e.target.value })} /></label>
        </div>
      </section>

      <section className="tarjeta">
        <h2>Asistente de decisión</h2>
        <Asistente arbol={dia.arbol} recorrido={insp.recorrido} onCambio={(r) => cambiar({ recorrido: r })} onAbrirHerramienta={dia.herramientas.length ? (h) => nav(`/dia/${dia.n}?h=${h}`) : undefined} />
      </section>

      <section className="tarjeta">
        <h2>Lista de verificación <small>({revisados} de {dia.checklist.length})</small></h2>
        <Checklist items={dia.checklist} respuestas={insp.checklist} onCambio={(r) => cambiar({ checklist: r })} />
      </section>

      <section className="tarjeta">
        <h2>Notas</h2>
        <textarea rows={4} value={insp.notas} onChange={(e) => cambiar({ notas: e.target.value })} placeholder="Acuerdos, instrucciones dadas, responsables…" />
      </section>

      <div className="acciones barra-final">
        <button onClick={async () => (await import("../report/pdf")).generarReporte(insp, dia)}>Descargar reporte PDF</button>
        <Link className="boton btn-sec" to="/inspecciones">Volver a la lista</Link>
        <button className="btn-peligro" onClick={() => setConfirmando(true)}>Borrar</button>
      </div>

      <ConfirmarDialogo
        abierto={confirmando}
        titulo="¿Borrar esta inspección?"
        mensaje={
          <>
            <p><b>{insp.obra || "Obra sin nombre"}</b> · Día {insp.dia} · {insp.elemento || "sin elemento"}</p>
            <p>Se borrará de este dispositivo con su checklist, fotos y notas. No se puede deshacer.</p>
          </>
        }
        onCancelar={() => setConfirmando(false)}
        onConfirmar={async () => {
          window.clearTimeout(temporizador.current); // que un guardado pendiente no la vuelva a crear
          setConfirmando(false);
          await borrar(insp.id);
          nav("/inspecciones");
        }}
      />
    </div>
  );
}
