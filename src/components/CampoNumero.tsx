import { useState } from "react";

/**
 * Deslizador + casilla numérica. El valor solo se aplica si es un número dentro de [min, max];
 * al salir de la casilla vuelve al último valor válido (evita 0, vacíos y NaN en los cálculos).
 */
export default function CampoNumero(props: { etiqueta: string; valor: number; min: number; max: number; paso: number; unidad?: string; onCambio: (v: number) => void }) {
  const { etiqueta, valor, min, max, paso, unidad, onCambio } = props;
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <label className="campo">
      <span>{etiqueta}</span>
      <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => { setTexto(null); onCambio(Number(e.target.value)); }} />
      <input
        type="number"
        min={min}
        max={max}
        step={paso}
        value={texto ?? valor}
        onChange={(e) => {
          setTexto(e.target.value);
          const v = Number(e.target.value.replace(",", "."));
          if (e.target.value.trim() !== "" && Number.isFinite(v) && v >= min && v <= max) onCambio(v);
        }}
        onBlur={() => setTexto(null)}
      />
      {unidad && <small>{unidad}</small>}
    </label>
  );
}
