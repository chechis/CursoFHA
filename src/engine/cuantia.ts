import type { Referencia } from "./tipos";

export type ZonaCuantia = "baja" | "sana" | "congestionada" | "solo-no-sismica" | "excede";

export interface RevisionCuantia {
  cuantia: number;
  zona: ZonaCuantia;
  cumpleGeneral: boolean; // 1 % ≤ ρ ≤ 8 %
  cumpleSismica: boolean; // 1 % ≤ ρ ≤ 6 % (marcos especiales)
  mensaje: string;
  ref: Referencia;
}

/** Límites de cuantía longitudinal en columnas (ACI 318-19, 10.6.1.1 y 18.7.4.1). */
export function revisarCuantia(cuantia: number): RevisionCuantia {
  const p = cuantia * 100;
  let zona: ZonaCuantia;
  let mensaje: string;
  if (p < 1) {
    zona = "baja";
    mensaje = "Menor al 1 % mínimo: no cumple.";
  } else if (p <= 4) {
    zona = "sana";
    mensaje = "Rango sano: se puede colar y vibrar bien, incluso en traslapes (práctica recomendada ≤ 4 %).";
  } else if (p <= 6) {
    zona = "congestionada";
    mensaje = "Permitido, pero congestionado: riesgo de cangrejeras. 6 % es el máximo en marcos especiales.";
  } else if (p <= 8) {
    zona = "solo-no-sismica";
    mensaje = "Solo sin exigencia sísmica especial; 8 % es el máximo absoluto.";
  } else {
    zona = "excede";
    mensaje = "Excede el 8 % máximo: no cumple.";
  }
  return {
    cuantia,
    zona,
    cumpleGeneral: p >= 1 && p <= 8,
    cumpleSismica: p >= 1 && p <= 6,
    mensaje,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, 10.6.1.1 y 18.7.4.1 (el ≤ 4 % es práctica recomendada)" },
  };
}
