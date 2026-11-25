import { AREA_VARILLA, type Referencia } from "./tipos";

/* =====================================================================
 * Día 5 · Muros estructurales especiales (ACI 318-19, 18.10):
 * esfuerzo en la fibra extrema con la sección bruta contra 0.2 f'c,
 * efecto de una cangrejera, espesor del borde, refuerzo del alma y cortante.
 * Entrada: m, t, t·m y kg/cm². Esfuerzos en kg/cm².
 * ===================================================================== */

export interface Muro {
  L: number; // largo del muro, lw (m)
  t: number; // espesor (m)
  hLibre: number; // altura libre del piso, hu (m)
  hw: number; // altura total del muro (m), para hw/lw
  fc: number; // kg/cm²
  fy: number; // kg/cm²
  P: number; // carga axial mayorada (t), compresión positiva
  M: number; // momento mayorado en la base (t·m); positivo comprime el extremo derecho
  Vu: number; // cortante mayorado (t)
  cangrejera: number; // largo inutilizado en un extremo (m)
  ladoCangrejera: "derecha" | "izquierda";
  c?: number; // profundidad del eje neutro que da el calculista (m), para el largo del borde
  // malla del alma (igual en las dos direcciones)
  mallaVarilla: number; // No.
  mallaSep: number; // separación (cm)
  mallaCapas: 1 | 2;
}

export interface RequisitoMuro {
  id: string;
  texto: string;
  articulo: string;
  cumple: boolean | null; // null: faltan datos
  detalle: string;
}

export interface ResultadoMuro {
  puntos: { x: number; s: number }[]; // esfuerzo a lo largo de la base (x en m desde el extremo izquierdo del muro original)
  inicio: number; // m, inicio de la sección útil
  fin: number; // m, fin de la sección útil
  extremo: "derecha" | "izquierda"; // extremo más comprimido
  sMax: number; // compresión en el extremo más comprimido
  sMin: number; // en el extremo opuesto (negativo = tensión)
  limite: number; // 0.2 f'c
  limiteFin: number; // 0.15 f'c: donde puede terminar el borde
  relacion: number; // sMax / límite
  requiereBorde: boolean;
  zonaExcede: number; // m desde el extremo comprimido donde σ > 0.2 f'c
  zonaContinua: number; // m desde el extremo comprimido donde σ > 0.15 f'c
  largoBorde: number | null; // máx(c − 0.1 lw, c/2), si se conoce c
  espesorMinimoBorde: number; // m, hu / 16
  espesorOk: boolean;
  espesorMinimoMuro: number; // m, máx(10 cm, mín(hu, lw) / 25)
  esbeltez: number; // hu / t
  rho: number; // cuantía de la malla en cada dirección
  phiVn: number; // t
  requisitos: RequisitoMuro[];
  ref: Referencia;
  refCangrejera: Referencia;
}

const f1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("es-GT");

export function analizarMuro(m: Muro): ResultadoMuro {
  const cang = Math.min(Math.max(0, m.cangrejera), m.L - 0.1);
  const inicio = m.ladoCangrejera === "izquierda" ? cang : 0;
  const fin = m.ladoCangrejera === "derecha" ? m.L - cang : m.L;
  const t = m.t * 100, a = inicio * 100, b = fin * 100, L = b - a; // cm
  const A = t * L, I = (t * L ** 3) / 12, xc = (a + b) / 2;
  const P = m.P * 1000; // kg
  // la carga sigue en el centro del muro original: si la sección útil se corre, aparece momento adicional
  const Mt = m.M * 1e5 + P * ((m.L * 100) / 2 - xc); // kg·cm, positivo comprime la derecha
  const s = (x: number) => P / A + (Mt * (x - xc)) / I;
  const n = 25;
  const puntos = Array.from({ length: n }, (_, i) => {
    const x = a + (L * i) / (n - 1);
    return { x: x / 100, s: s(x) };
  });
  const sDer = s(b), sIzq = s(a);
  const extremo = sDer >= sIzq ? "derecha" : "izquierda";
  const sMax = Math.max(sDer, sIzq), sMin = Math.min(sDer, sIzq);
  const limite = 0.2 * m.fc, limiteFin = 0.15 * m.fc;
  // largo desde el extremo comprimido donde σ supera un valor
  const largoSobre = (valor: number) => {
    if (sMax <= valor || Math.abs(Mt) < 1e-9) return sMax > valor ? L / 100 : 0;
    const xLim = xc + ((valor - P / A) * I) / Mt;
    const d = extremo === "derecha" ? b - xLim : xLim - a;
    return Math.min(L, Math.max(0, d)) / 100;
  };
  const zonaExcede = largoSobre(limite);
  const zonaContinua = largoSobre(limiteFin);
  const largoBorde = m.c && m.c > 0 ? Math.max(m.c - 0.1 * m.L, m.c / 2) : null;
  const espesorMinimoBorde = m.hLibre / 16;
  const espesorMinimoMuro = Math.max(0.1, Math.min(m.hLibre, m.L) / 25);

  // alma: malla, dos capas y cortante (18.10.2 y 18.10.4)
  const Acv = t * m.L * 100; // cm², sección bruta del alma (largo total)
  const raiz = Math.sqrt(m.fc);
  const Ab = AREA_VARILLA[m.mallaVarilla] ?? 0;
  const rho = (m.mallaCapas * Ab) / (m.mallaSep * t);
  const hwlw = m.hw / m.L;
  const alfa = hwlw <= 1.5 ? 0.8 : hwlw >= 2 ? 0.53 : 0.8 - ((0.8 - 0.53) * (hwlw - 1.5)) / 0.5; // 3√f'c → 2√f'c (psi)
  const Vn = Math.min(Acv * (alfa * raiz + rho * m.fy), 2.12 * raiz * Acv) / 1000; // ≤ 8√f'c Acv
  const phiVn = 0.75 * Vn;
  const Vu = Math.max(0, m.Vu);
  const cortanteBajo = Vu * 1000 <= 0.27 * raiz * Acv; // ≤ λ√f'c Acv (psi): se permite la cuantía de 11.6
  const rhoMin = cortanteBajo ? 0.002 : 0.0025;
  const dosCapas = Vu * 1000 > 0.53 * raiz * Acv || hwlw >= 2;

  const requisitos: RequisitoMuro[] = [
    {
      id: "espesor-borde", articulo: "18.10.6.4(b)",
      texto: "Espesor en la zona del borde ≥ hu / 16",
      cumple: !(sMax > limite) ? true : m.t >= espesorMinimoBorde - 1e-9,
      detalle: sMax > limite ? `${f1(m.t * 100)} cm contra ${f1(espesorMinimoBorde * 100)} cm` : "no se requiere borde especial",
    },
    {
      id: "espesor-muro", articulo: "11.3.1.1",
      texto: "Espesor del muro ≥ máx(10 cm, mín(hu, lw) / 25)",
      cumple: m.t >= espesorMinimoMuro - 1e-9,
      detalle: `${f1(m.t * 100)} cm contra ${f1(espesorMinimoMuro * 100)} cm`,
    },
    {
      id: "largo-borde", articulo: "18.10.6.4(a)",
      texto: "Largo del elemento de borde ≥ máx(c − 0.1 lw, c/2)",
      cumple: null,
      detalle: largoBorde === null ? "falta c (lo da el calculista)" : `mín. ${f1(largoBorde * 100)} cm desde cada extremo`,
    },
    {
      id: "rho", articulo: cortanteBajo ? "18.10.2.1 (cuantía de 11.6)" : "18.10.2.1",
      texto: `Cuantía de la malla ≥ ${(rhoMin * 100).toFixed(2)} % en cada dirección`,
      cumple: rho >= rhoMin - 1e-9,
      detalle: `${m.mallaCapas} capa${m.mallaCapas > 1 ? "s" : ""} No. ${m.mallaVarilla} @ ${f1(m.mallaSep)} cm → ${(rho * 100).toFixed(3)} %`,
    },
    {
      id: "sep", articulo: "18.10.2.1",
      texto: "Separación de la malla ≤ 45 cm",
      cumple: m.mallaSep <= 45 + 1e-9,
      detalle: `${f1(m.mallaSep)} cm`,
    },
    {
      id: "capas", articulo: "18.10.2.2",
      texto: "Dos capas de malla si Vu > 0.53 Acv √f'c o hw/lw ≥ 2",
      cumple: dosCapas ? m.mallaCapas === 2 : true,
      detalle: `${dosCapas ? "se requieren 2 capas" : "basta 1 capa"} (hw/lw = ${hwlw.toFixed(2)}; 0.53 Acv √f'c = ${f1((0.53 * raiz * Acv) / 1000)} t); tiene ${m.mallaCapas}`,
    },
    {
      id: "cortante", articulo: "18.10.4.1",
      texto: "Cortante Vu ≤ φVn = 0.75 · Acv (αc √f'c + ρt fy)",
      cumple: Vu > 0 ? Vu <= phiVn + 1e-9 : null,
      detalle: Vu > 0 ? `Vu = ${f1(Vu)} t · φVn = ${f1(phiVn)} t (αc = ${alfa.toFixed(2)})` : `falta Vu · φVn = ${f1(phiVn)} t`,
    },
  ];

  return {
    puntos,
    inicio,
    fin,
    extremo,
    sMax,
    sMin,
    limite,
    limiteFin,
    relacion: sMax / limite,
    requiereBorde: sMax > limite + 1e-9,
    zonaExcede,
    zonaContinua,
    largoBorde,
    espesorMinimoBorde,
    espesorOk: m.t >= espesorMinimoBorde - 1e-9,
    espesorMinimoMuro,
    esbeltez: m.hLibre / m.t,
    rho,
    phiVn,
    requisitos,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, 18.10.6.3 (σ > 0.2 f'c con sección bruta; el borde puede terminar donde σ < 0.15 f'c) y 18.10.6.4" },
    refCangrejera: { etiqueta: "didactica", fuente: "Cangrejera: sección útil recortada con la carga en el centro del muro original" },
  };
}

export const MURO_CURSO: Muro = {
  L: 3, t: 0.1, hLibre: 2.5, hw: 2.5, fc: 210, fy: 4200, P: 30, M: 56, Vu: 0,
  cangrejera: 0, ladoCangrejera: "derecha", mallaVarilla: 3, mallaSep: 20, mallaCapas: 1,
};
