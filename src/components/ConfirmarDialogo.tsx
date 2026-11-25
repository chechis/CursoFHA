import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  textoConfirmar?: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}

/**
 * Ventana de confirmación propia de la app (usa <dialog>, que se cierra con Esc).
 * El foco inicial queda en "Cancelar" para que un Enter accidental no borre nada.
 */
export default function ConfirmarDialogo({ abierto, titulo, mensaje, textoConfirmar = "Sí, borrar", onConfirmar, onCancelar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) {
      d.showModal();
      cancelar.current?.focus();
    } else if (!abierto && d.open) {
      d.close();
    }
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="dialogo"
      aria-labelledby="dialogo-titulo"
      onCancel={(e) => { e.preventDefault(); onCancelar(); }}
      onClick={(e) => { if (e.target === ref.current) onCancelar(); }}
    >
      <h2 id="dialogo-titulo">{titulo}</h2>
      <div className="dialogo-mensaje">{mensaje}</div>
      <div className="acciones">
        <button ref={cancelar} className="btn-sec" onClick={onCancelar}>Cancelar</button>
        <button className="btn-peligro-lleno" onClick={onConfirmar}>{textoConfirmar}</button>
      </div>
    </dialog>
  );
}
