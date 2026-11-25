/**
 * Etiqueta que acompaña a cada resultado de la app.
 * - "normativa": verificación según ACI 318-19, con pruebas automáticas contra casos resueltos.
 * - "didactica": modelo simplificado para entender el comportamiento; no es una revisión de diseño.
 */
export type Etiqueta = "normativa" | "didactica";

export interface Referencia {
  etiqueta: Etiqueta;
  /** Norma y sección, p. ej. "ACI 318-19, 26.12.3.1" */
  fuente: string;
}

/** Áreas de varillas de refuerzo (cm²), designación en octavos de pulgada. */
export const AREA_VARILLA: Record<number, number> = {
  3: 0.71,
  4: 1.27,
  5: 1.98,
  6: 2.85,
  7: 3.88,
  8: 5.07,
  9: 6.45,
  10: 8.19,
  11: 10.06,
};

/** Módulo de elasticidad del acero de refuerzo, kg/cm² (≈ 200 GPa). */
export const ES = 2.04e6;
