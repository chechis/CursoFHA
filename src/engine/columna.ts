import { AREA_VARILLA, ES, type Referencia } from "./tipos";

/**
 * Columna rectangular de concreto reforzado con estribos.
 * Unidades de entrada: cm y kg/cm². Resultados: t y t·m.
 */
export interface SeccionColumna {
  b: number; // ancho perpendicular al plano de flexión (cm)
  h: number; // peralte en el plano de flexión (cm)
  recubrimiento: number; // del borde al centro de las varillas (cm)
  varilla: number; // número de varilla (3–11)
  barrasPorCara: number; // varillas en cada cara paralela al eje neutro (≥ 2)
  barrasIntermedias: number; // varillas intermedias en cada cara lateral (≥ 0)
  fc: number; // kg/cm²
  fy: number; // kg/cm²
}

export interface PuntoPM {
  M: number; // t·m
  P: number; // t (compresión positiva)
}

export interface DiagramaPM {
  diseno: PuntoPM[]; // φMn – φPn (con el tope 0.80 φPo)
  nominal: PuntoPM[]; // Mn – Pn
  Po: number; // t
  phiPnMax: number; // t
  phiMo: number; // flexión pura, t·m
  Ast: number; // cm²
  cuantia: number; // Ast / Ag
  ref: Referencia;
}

interface Capa {
  d: number; // profundidad desde la fibra más comprimida (cm)
  As: number; // cm²
}

export function capas(s: SeccionColumna): Capa[] {
  const Ab = AREA_VARILLA[s.varilla];
  if (!Ab) throw new Error(`Varilla No. ${s.varilla} no definida`);
  const n = Math.max(2, Math.round(s.barrasPorCara));
  const m = Math.max(0, Math.round(s.barrasIntermedias));
  const out: Capa[] = [{ d: s.recubrimiento, As: n * Ab }];
  const libre = s.h - 2 * s.recubrimiento;
  for (let i = 1; i <= m; i++) out.push({ d: s.recubrimiento + (libre * i) / (m + 1), As: 2 * Ab });
  out.push({ d: s.h - s.recubrimiento, As: n * Ab });
  return out;
}

/** β1 según ACI 318-19 (Tabla 22.2.2.4.3), con f'c en kg/cm². */
export function beta1(fc: number): number {
  if (fc <= 280) return 0.85;
  if (fc >= 560) return 0.65;
  return 0.85 - (0.05 * (fc - 280)) / 70;
}

/** Factor φ para columnas con estribos (ACI 318-19, Tabla 21.2.2). */
export function phiEstribos(et: number, fy: number): number {
  const ety = fy / ES;
  if (et <= ety) return 0.65;
  if (et >= ety + 0.003) return 0.9;
  return 0.65 + (0.25 * (et - ety)) / 0.003;
}

function puntoParaC(s: SeccionColumna, cs: Capa[], c: number) {
  const b1 = beta1(s.fc);
  const a = Math.min(b1 * c, s.h);
  const Cc = 0.85 * s.fc * a * s.b;
  let P = Cc;
  let M = Cc * (s.h / 2 - a / 2);
  for (const capa of cs) {
    const eps = (0.003 * (c - capa.d)) / c;
    let fs = Math.max(-s.fy, Math.min(s.fy, eps * ES));
    if (capa.d < a) fs -= 0.85 * s.fc; // concreto desplazado por la varilla
    P += fs * capa.As;
    M += fs * capa.As * (s.h / 2 - capa.d);
  }
  const dt = Math.max(...cs.map((x) => x.d));
  const et = (0.003 * (dt - c)) / c;
  return { P: P / 1000, M: M / 1e5, phi: phiEstribos(et, s.fy) };
}

/** Diagrama de interacción en la dirección de h (ACI 318-19, cap. 22). */
export function diagramaPM(s: SeccionColumna, puntos = 120): DiagramaPM {
  const cs = capas(s);
  const Ag = s.b * s.h;
  const Ast = cs.reduce((t, x) => t + x.As, 0);
  const Po = (0.85 * s.fc * (Ag - Ast) + s.fy * Ast) / 1000;
  const tope = 0.8 * 0.65 * Po;
  const nominal: PuntoPM[] = [{ M: 0, P: Po }];
  const diseno: PuntoPM[] = [{ M: 0, P: tope }];
  // c desde muy grande (compresión pura) hasta muy pequeño (casi tensión pura)
  for (let i = 0; i <= puntos; i++) {
    const t = i / puntos;
    const c = 3 * s.h * Math.pow(0.002, t); // barrido logarítmico
    const r = puntoParaC(s, cs, c);
    nominal.push({ M: r.M, P: r.P });
    diseno.push({ M: r.phi * r.M, P: Math.min(r.phi * r.P, tope) });
  }
  const Tn = (s.fy * Ast) / 1000;
  nominal.push({ M: 0, P: -Tn });
  diseno.push({ M: 0, P: -0.9 * Tn });

  // flexión pura: interpolar donde φPn cruza cero
  let phiMo = 0;
  for (let i = 0; i < diseno.length - 1; i++) {
    const p1 = diseno[i], p2 = diseno[i + 1];
    if (p1.P >= 0 && p2.P < 0) {
      phiMo = p1.M + (p1.P / (p1.P - p2.P)) * (p2.M - p1.M);
      break;
    }
  }
  return {
    diseno,
    nominal,
    Po,
    phiPnMax: tope,
    phiMo,
    Ast,
    cuantia: Ast / Ag,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, cap. 22 y Tabla 21.2.2 (columnas con estribos)" },
  };
}

/** Momento resistente φMn disponible para una carga axial Pu (rama exterior del diagrama). */
export function momentoResistente(diagrama: DiagramaPM, Pu: number): number | null {
  if (Pu > diagrama.phiPnMax + 1e-9) return null;
  const d = diagrama.diseno;
  let mejor: number | null = null;
  for (let i = 0; i < d.length - 1; i++) {
    const a = d[i], b = d[i + 1];
    if ((a.P - Pu) * (b.P - Pu) <= 0 && a.P !== b.P) {
      const M = a.M + ((Pu - a.P) / (b.P - a.P)) * (b.M - a.M);
      mejor = mejor === null ? M : Math.max(mejor, M);
    }
  }
  return mejor;
}

export interface Revision {
  phiMn: number | null;
  utilizacion: number; // Mu / φMn (∞ si Pu supera φPn,max)
  cumple: boolean;
}

export function revisarDemanda(diagrama: DiagramaPM, Pu: number, Mu: number): Revision {
  const phiMn = momentoResistente(diagrama, Pu);
  if (phiMn === null || phiMn <= 0) return { phiMn, utilizacion: Infinity, cumple: false };
  const utilizacion = Math.abs(Mu) / phiMn;
  return { phiMn, utilizacion, cumple: utilizacion <= 1 };
}
