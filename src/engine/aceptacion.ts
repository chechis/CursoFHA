import type { Referencia } from "./tipos";

/**
 * Criterios de aceptación de resistencia del concreto (ACI 318-19, sección 26.12).
 * Unidades: kg/cm².
 */

export interface ResultadoCilindros {
  cumple: boolean;
  promediosMoviles: number[]; // promedio de cada 3 ensayos consecutivos
  criterioA: boolean; // todo promedio de 3 consecutivos ≥ f'c
  criterioB: boolean; // ningún ensayo por debajo del límite individual
  limiteIndividual: number;
  ensayosBajos: number[]; // índices (base 0) de ensayos bajo el límite individual
  ref: Referencia;
  nota?: string;
}

/**
 * Cada "ensayo" es el promedio de 2 cilindros de 150×300 mm (o 3 de 100×200 mm).
 * (a) Todo promedio de 3 ensayos consecutivos ≥ f'c.
 * (b) Ningún ensayo menor que f'c − 35 kg/cm² si f'c ≤ 350 kg/cm², o menor que 0.90 f'c si f'c > 350 kg/cm².
 */
export function aceptarCilindros(fc: number, ensayos: number[]): ResultadoCilindros {
  const limiteIndividual = fc <= 350 ? fc - 35 : 0.9 * fc;
  const promediosMoviles: number[] = [];
  for (let i = 0; i + 2 < ensayos.length; i++) promediosMoviles.push((ensayos[i] + ensayos[i + 1] + ensayos[i + 2]) / 3);
  const criterioA = promediosMoviles.every((p) => p >= fc - 1e-9);
  const ensayosBajos = ensayos.map((v, i) => (v < limiteIndividual - 1e-9 ? i : -1)).filter((i) => i >= 0);
  const criterioB = ensayosBajos.length === 0;
  const nota =
    ensayos.length < 3
      ? "Con menos de 3 ensayos solo se puede evaluar el criterio individual (b)."
      : undefined;
  return {
    cumple: criterioA && criterioB,
    promediosMoviles,
    criterioA,
    criterioB,
    limiteIndividual,
    ensayosBajos,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, 26.12.3.1" },
    nota,
  };
}

export interface ResultadoNucleos {
  cumple: boolean;
  promedio: number;
  minimo: number;
  limitePromedio: number; // 0.85 f'c
  limiteIndividual: number; // 0.75 f'c
  ref: Referencia;
  nota?: string;
}

/**
 * Núcleos extraídos (mínimo 3 por zona representada):
 * el concreto se considera estructuralmente adecuado si el promedio ≥ 0.85 f'c
 * y ningún núcleo es menor que 0.75 f'c.
 */
export function aceptarNucleos(fc: number, nucleos: number[]): ResultadoNucleos {
  const promedio = nucleos.reduce((a, b) => a + b, 0) / Math.max(1, nucleos.length);
  const minimo = nucleos.length ? Math.min(...nucleos) : 0;
  const limitePromedio = 0.85 * fc;
  const limiteIndividual = 0.75 * fc;
  const cumple = nucleos.length >= 3 && promedio >= limitePromedio - 1e-9 && minimo >= limiteIndividual - 1e-9;
  return {
    cumple,
    promedio,
    minimo,
    limitePromedio,
    limiteIndividual,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, 26.12.6.1" },
    nota: nucleos.length < 3 ? "La norma pide al menos 3 núcleos por zona dudosa." : undefined,
  };
}
