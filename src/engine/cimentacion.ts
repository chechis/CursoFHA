import type { Referencia } from "./tipos";

/* =====================================================================
 * Zapata aislada rígida: presión de contacto con carga y momento en una
 * dirección, regla del tercio central y asentamiento con módulo de balasto.
 * Unidades: m, t, t/m², t/m³.
 * ===================================================================== */

export interface Zapata {
  B: number; // lado en la dirección del momento (m)
  L: number; // lado perpendicular (m)
  P: number; // carga axial de servicio (t)
  M: number; // momento de servicio en la dirección de B (t·m)
  descentramiento: number; // columna corrida respecto al centro de la zapata, en la dirección de B (m)
  qAdm: number; // presión admisible del suelo (t/m²)
  ks: number; // módulo de balasto (t/m³)
  Df?: number; // profundidad de desplante (m): suma el peso de la zapata y del relleno encima
}

/** Peso unitario promedio de concreto y relleno sobre la zapata (t/m³). */
export const GAMMA_PROMEDIO = 2.0;

export interface ResultadoZapata {
  Pt: number; // carga total con peso propio y relleno (t)
  pesoPropio: number; // t
  Mt: number; // momento total, con signo (t·m)
  ladoMax: "derecha" | "izquierda"; // lado donde la presión es mayor (+B a la derecha)
  FSvolteo: number; // (Pt · B/2) / |Mt|
  e: number; // excentricidad total (m)
  limiteTercio: number; // B/6 (m)
  dentroTercio: boolean;
  vuelca: boolean; // e ≥ B/2: no hay equilibrio
  qMax: number;
  qMin: number; // 0 si parte de la base se despega
  largoContacto: number; // longitud de base en contacto (m)
  utilizacion: number; // qMax / qAdm
  cumple: boolean;
  asentamiento: number; // asentamiento medio (mm), qProm / ks
  giro: number; // diferencia de asentamiento entre bordes (mm)
  ref: Referencia;
}

export function analizarZapata(z: Zapata): ResultadoZapata {
  const A = z.B * z.L;
  const pesoPropio = A * (z.Df ?? 0) * GAMMA_PROMEDIO;
  const Pt = z.P + pesoPropio;
  // el peso propio actúa en el centro de la zapata: solo P genera momento por descentramiento
  const Mt = z.M + z.P * z.descentramiento;
  const e = Pt > 0 ? Math.abs(Mt) / Pt : 0;
  const limiteTercio = z.B / 6;
  let qMax: number, qMin: number, largo: number;
  const vuelca = e >= z.B / 2;
  if (vuelca) {
    qMax = Infinity;
    qMin = 0;
    largo = 0;
  } else if (e <= limiteTercio) {
    qMax = Pt / A + (6 * Pt * e) / (z.L * z.B ** 2);
    qMin = Pt / A - (6 * Pt * e) / (z.L * z.B ** 2);
    largo = z.B;
  } else {
    largo = 3 * (z.B / 2 - e);
    qMax = (2 * Pt) / (z.L * largo);
    qMin = 0;
  }
  const qProm = Pt / A;
  const asentamiento = (qProm / z.ks) * 1000;
  const giro = Number.isFinite(qMax) ? ((qMax - qMin) / z.ks) * 1000 : Infinity;
  const utilizacion = qMax / z.qAdm;
  return {
    Pt,
    pesoPropio,
    Mt,
    ladoMax: Mt >= 0 ? "derecha" : "izquierda",
    FSvolteo: Math.abs(Mt) > 1e-9 ? (Pt * z.B) / 2 / Math.abs(Mt) : Infinity,
    e,
    limiteTercio,
    dentroTercio: e <= limiteTercio + 1e-9,
    vuelca,
    qMax,
    qMin,
    largoContacto: largo,
    utilizacion,
    cumple: !vuelca && utilizacion <= 1 + 1e-9,
    asentamiento,
    giro,
    ref: { etiqueta: "didactica", fuente: "Zapata rígida con presión lineal; asentamiento = q / ks (modelo de resortes); FS al volteo usual ≥ 1.5" },
  };
}

export const SUELOS_ZAPATA = {
  firme: { nombre: "Suelo firme (estudio)", qAdm: 25, ks: 4000 },
  relleno: { nombre: "Relleno no controlado", qAdm: 10, ks: 1000 },
} as const;

/* =====================================================================
 * Pilote: capacidad por fricción en el fuste y apoyo en la punta,
 * con un factor de seguridad. Unidades: m, t, t/m².
 * ===================================================================== */

export interface Estrato {
  nombre: string;
  espesor: number; // m
  fs: number; // fricción unitaria admisible última en el fuste (t/m²)
  qp: number; // capacidad unitaria de punta última si la punta queda en este estrato (t/m²)
}

export interface Pilotaje {
  D: number; // diámetro (m)
  L: number; // longitud (m)
  FS: number; // factor de seguridad
  nPilotes: number;
  cargaTotal: number; // carga de servicio que llega al cabezal (t)
  hNegativa?: number; // espesor superior de suelo que se asienta (relleno, arcilla blanda): fricción negativa (m)
}

/** Empotramiento mínimo usual de la punta en el estrato de apoyo, en diámetros. */
export const EMPOTRAMIENTO_D = 3;

export interface ResultadoPilote {
  Qs: number; // t
  Qp: number; // t
  Qadm: number; // t
  Qneg: number; // carga de arrastre por fricción negativa (t), se suma a la demanda
  demanda: number; // t por pilote, incluida la fricción negativa
  empotramiento: number; // m dentro del estrato de la punta
  empotramientoOk: boolean; // ≥ 3 D
  fueraDePerfil: boolean; // el pilote es más largo que el perfil conocido
  cumple: boolean;
  estratoPunta: string;
  pilotesNecesarios: number | null; // con la longitud actual; null si la capacidad es nula
  longitudNecesaria: number | null; // m, mínima por capacidad (paso 0.5 m); null si el perfil no alcanza
  profundidadPerfil: number;
  ref: Referencia;
}

/** Capacidad admisible de un pilote de longitud L en el perfil dado. */
export function capacidadPilote(perfil: Estrato[], D: number, L: number, FS: number, hNegativa = 0) {
  const per = Math.PI * D;
  const Ap = (Math.PI * D * D) / 4;
  let tope = 0;
  let Qs = 0, Qneg = 0;
  let punta: Estrato | undefined;
  let topePunta = 0;
  const hN = Math.min(Math.max(0, hNegativa), L);
  for (const e of perfil) {
    const fondo = tope + e.espesor;
    const tramo = Math.max(0, Math.min(L, fondo) - tope);
    // la parte dentro del suelo que se asienta empuja hacia abajo en lugar de sostener
    const tramoNeg = Math.max(0, Math.min(hN, fondo, L) - tope);
    Qs += e.fs * per * (tramo - tramoNeg);
    Qneg += e.fs * per * tramoNeg;
    if (!punta && L > tope && L <= fondo + 1e-9) { punta = e; topePunta = tope; }
    tope = fondo;
  }
  const fueraDePerfil = L > tope + 1e-9;
  if (!punta) { punta = perfil[perfil.length - 1]; topePunta = tope - punta.espesor; } // más allá del perfil: solo se toma la punta del último estrato
  const Qp = punta.qp * Ap;
  const empotramiento = Math.min(L, tope) - topePunta;
  return { Qs, Qp, Qneg, Qadm: (Qs + Qp) / FS, estratoPunta: punta.nombre, empotramiento, empotramientoOk: empotramiento >= EMPOTRAMIENTO_D * D - 1e-9, fueraDePerfil };
}

export function analizarPilotes(perfil: Estrato[], p: Pilotaje): ResultadoPilote {
  const c = capacidadPilote(perfil, p.D, p.L, p.FS, p.hNegativa);
  const demanda = p.cargaTotal / Math.max(1, p.nPilotes) + c.Qneg;
  const profundidadPerfil = perfil.reduce((t, e) => t + e.espesor, 0);
  let longitudNecesaria: number | null = null;
  for (let L = 1; L <= profundidadPerfil + 1e-9; L += 0.5) {
    const cL = capacidadPilote(perfil, p.D, L, p.FS, p.hNegativa);
    if (cL.Qadm >= p.cargaTotal / Math.max(1, p.nPilotes) + cL.Qneg) {
      longitudNecesaria = L;
      break;
    }
  }
  return {
    ...c,
    demanda,
    cumple: c.Qadm >= demanda - 1e-9,
    // con fricción negativa cada pilote suma su propio arrastre: n ≥ carga / (Qadm − Qneg)
    pilotesNecesarios: c.Qadm - c.Qneg > 1e-9 ? Math.ceil(p.cargaTotal / (c.Qadm - c.Qneg)) : null,
    longitudNecesaria,
    profundidadPerfil,
    ref: { etiqueta: "didactica", fuente: "Capacidad = (fricción del fuste + punta) ÷ FS ≥ carga + fricción negativa; empotramiento de punta ≥ 3D (práctica usual); parámetros del suelo los define el geotecnista" },
  };
}

export const PERFIL_ESTUDIO: Estrato[] = [
  { nombre: "Arcilla firme", espesor: 10, fs: 4.8, qp: 54 },
  { nombre: "Arena densa", espesor: 10, fs: 6, qp: 350 },
];

export const PERFIL_REAL: Estrato[] = [
  { nombre: "Arcilla blanda", espesor: 16, fs: 2.5, qp: 22.5 },
  { nombre: "Arena densa", espesor: 6, fs: 6, qp: 350 },
];
