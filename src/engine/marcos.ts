import { diagramaPM, type SeccionColumna } from "./columna";
import { AREA_VARILLA, DIAMETRO_VARILLA, type Referencia } from "./tipos";

/* =====================================================================
 * Día 4 · Marcos especiales: columna fuerte – viga débil, corte por
 * capacidad, fuerza en el nudo y mecanismo de colapso del pórtico.
 * Unidades de entrada: cm y kg/cm². Resultados: t y t·m.
 * ===================================================================== */

export interface ArmadoViga {
  nSup: number; // varillas arriba
  vSup: number; // número de varilla arriba
  nInf: number; // varillas abajo
  vInf: number; // número de varilla abajo
}

export interface Viga {
  b: number; // cm
  h: number; // cm
  recubrimiento: number; // al centro de las varillas (cm)
  fc: number;
  fy: number;
  luzLibre: number; // m, entre caras de columnas
  acerosLosa: number; // cm² de acero de losa que trabaja con la viga (momento negativo)
}

export const areaArmado = (n: number, v: number) => n * (AREA_VARILLA[v] ?? 0);

/** Momento de una sección rectangular con acero en tensión (sin contar el de compresión), t·m. */
export function momentoViga(As: number, v: Viga, factorFy = 1): number {
  const d = v.h - v.recubrimiento;
  const fy = v.fy * factorFy;
  const a = (As * fy) / (0.85 * v.fc * v.b);
  return (As * fy * (d - a / 2)) / 1e5;
}

/** Momento nominal Mn de la columna para una carga axial P (t), de la curva nominal (t·m). */
export function momentoNominalColumna(s: SeccionColumna, P: number): number {
  const d = diagramaPM(s, 200).nominal;
  let mejor = 0;
  for (let i = 0; i < d.length - 1; i++) {
    const a = d[i], b = d[i + 1];
    if ((a.P - P) * (b.P - P) <= 0 && a.P !== b.P) mejor = Math.max(mejor, a.M + ((P - a.P) / (b.P - a.P)) * (b.M - a.M));
  }
  return mejor;
}

/** Confinamiento del nudo por vigas (Tabla 18.8.4.3, columna continua). */
export type ConfinamientoNudo = "cuatro" | "tres" | "otro";
export const COEF_NUDO: Record<ConfinamientoNudo, { psi: number; kg: number; texto: string }> = {
  cuatro: { psi: 20, kg: 5.3, texto: "vigas en las cuatro caras" },
  tres: { psi: 15, kg: 4.0, texto: "vigas en tres caras o en dos opuestas" },
  otro: { psi: 12, kg: 3.2, texto: "otros casos" },
};

export interface OpcionesNudo {
  PArriba?: number; // carga axial de la columna de arriba (t); por defecto igual a la de abajo
  hPiso?: number; // altura de piso (m), para estimar el cortante de la columna en el nudo
  confinamiento?: ConfinamientoNudo;
  wu?: number; // carga de gravedad mayorada sobre la viga (t/m), para el corte de diseño completo
}

export interface RequisitoMarco {
  id: string;
  texto: string;
  articulo: string;
  cumple: boolean;
  detalle: string;
}

export interface ResultadoNudo {
  Asup: number;
  Ainf: number;
  MnSup: number; // momento negativo de la viga (incluye acero de losa)
  MnInf: number; // momento positivo
  sumaVigas: number; // ΣMnb
  Mnc: number; // de la columna de abajo
  MncArriba: number; // de la columna de arriba
  sumaColumnas: number; // ΣMnc
  relacion: number; // ΣMnc / ΣMnb
  cumple: boolean; // ≥ 1.2
  corteSismico: number; // (Mpr1 + Mpr2) / ln, t
  corteDiseno: number; // Ve = corte sísmico + wu ln / 2, t
  fuerzaNudo: number; // T que entra al nudo: 1.25 fy (As sup + As inf) en interior, 1.25 fy As en exterior, t
  cortanteColumna: number; // t, estimado con ΣMpr / altura de piso
  Vj: number; // cortante en el nudo = fuerza − cortante de columna, t
  phiVnNudo: number; // φ Vn del nudo, t
  nudoCumple: boolean;
  requisitos: RequisitoMarco[]; // revisiones de detalle (nudo y viga)
  ref: Referencia;
}

/**
 * Nudo de un marco especial. Interior: llegan dos vigas (una con momento negativo y otra positivo).
 * Exterior: llega una viga (se toma el mayor de sus dos momentos).
 */
export function revisarNudo(viga: Viga, armado: ArmadoViga, columna: SeccionColumna, Pcol: number, tipo: "interior" | "exterior", op: OpcionesNudo = {}): ResultadoNudo {
  const Asup = areaArmado(armado.nSup, armado.vSup) + viga.acerosLosa;
  const Ainf = areaArmado(armado.nInf, armado.vInf);
  const MnSup = momentoViga(Asup, viga);
  const MnInf = momentoViga(Ainf, viga);
  const sumaVigas = tipo === "interior" ? MnSup + MnInf : Math.max(MnSup, MnInf);
  // 18.7.3.2: cada columna con su propia carga (la de arriba carga menos y suele tener menor Mn)
  const Mnc = momentoNominalColumna(columna, Pcol);
  const MncArriba = momentoNominalColumna(columna, op.PArriba ?? Pcol);
  const sumaColumnas = Mnc + MncArriba;
  const relacion = sumaColumnas / sumaVigas;
  const MprSup = momentoViga(Asup, viga, 1.25);
  const MprInf = momentoViga(Ainf, viga, 1.25);
  const corteSismico = (MprSup + MprInf) / viga.luzLibre;
  const corteDiseno = corteSismico + ((op.wu ?? 0) * viga.luzLibre) / 2;

  // 18.8.2.1: fuerzas en el acero de la viga en la cara del nudo con 1.25 fy
  const Asb = areaArmado(armado.nSup, armado.vSup); // acero de viga que cruza o se ancla (sin el de losa en el detalle de anclaje)
  const T = tipo === "interior" ? 1.25 * viga.fy * (Asup + Ainf) : 1.25 * viga.fy * Math.max(Asup, Ainf);
  const fuerzaNudo = T / 1000;
  const sumaMpr = tipo === "interior" ? MprSup + MprInf : Math.max(MprSup, MprInf);
  const cortanteColumna = sumaMpr / (op.hPiso ?? 3.5); // puntos de inflexión a media altura de las columnas
  const Vj = Math.max(0, fuerzaNudo - cortanteColumna);
  const conf = op.confinamiento ?? (tipo === "interior" ? "cuatro" : "tres");
  const Aj = columna.b * columna.h; // la viga es más angosta que la columna: ancho efectivo = ancho de columna (18.8.4.2)
  const phiVnNudo = (0.85 * COEF_NUDO[conf].kg * Math.sqrt(viga.fc) * Aj) / 1000;

  // revisiones de detalle
  const dbMax = Math.max(DIAMETRO_VARILLA[armado.vSup] ?? 0, DIAMETRO_VARILLA[armado.vInf] ?? 0);
  const d = viga.h - viga.recubrimiento;
  const bd = viga.b * d;
  const rhoSup = areaArmado(armado.nSup, armado.vSup) / bd, rhoInf = Ainf / bd;
  const rhoMin = Math.max((0.8 * Math.sqrt(viga.fc)) / viga.fy, 14 / viga.fy);
  const f1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("es-GT");
  const requisitos: RequisitoMarco[] = [];
  if (tipo === "interior") {
    requisitos.push({
      id: "20db", articulo: "18.8.2.3",
      texto: "Lado de la columna ≥ 20 db de la varilla de viga que cruza el nudo",
      cumple: columna.h >= 20 * dbMax - 1e-9,
      detalle: `${f1(columna.h)} cm contra 20 × ${dbMax.toFixed(2)} = ${f1(20 * dbMax)} cm`,
    });
  } else {
    // 18.8.5.1: longitud de desarrollo con gancho estándar, en SI: fy db / (5.4 √f'c), ≥ 8 db y ≥ 150 mm
    const fyMPa = viga.fy * 0.0980665, fcMPa = viga.fc * 0.0980665;
    const ldh = Math.max(8 * dbMax, 15, (fyMPa * dbMax) / (5.4 * Math.sqrt(fcMPa)));
    const disponible = columna.h - 5; // hasta el refuerzo del lado opuesto, aprox.
    requisitos.push({
      id: "ldh", articulo: "18.8.5.1",
      texto: "Anclaje con gancho dentro de la columna: ldh ≥ máx(8 db, 15 cm, fy db / 5.4√f'c)",
      cumple: disponible >= ldh - 1e-9,
      detalle: `requiere ${f1(ldh)} cm; caben ≈ ${f1(disponible)} cm`,
    });
  }
  requisitos.push({
    id: "nudo", articulo: "18.8.4 (Tabla 18.8.4.3)",
    texto: `Cortante del nudo Vj ≤ φVn = 0.85 · ${COEF_NUDO[conf].kg}√f'c · Aj (${COEF_NUDO[conf].texto})`,
    cumple: Vj <= phiVnNudo + 1e-9,
    detalle: `Vj = ${f1(Vj)} t · φVn = ${f1(phiVnNudo)} t`,
  });
  requisitos.push({
    id: "rho-max", articulo: "18.6.3.1",
    texto: "Cuantía de la viga ≤ 2.5 % arriba y abajo",
    cumple: rhoSup <= 0.025 + 1e-9 && rhoInf <= 0.025 + 1e-9,
    detalle: `arriba ${(rhoSup * 100).toFixed(2)} % · abajo ${(rhoInf * 100).toFixed(2)} %`,
  });
  requisitos.push({
    id: "rho-min", articulo: "18.6.3.1 y 9.6.1.2",
    texto: "Cuantía de la viga ≥ máx(0.8√f'c / fy, 14 / fy) arriba y abajo",
    cumple: rhoSup >= rhoMin - 1e-9 && rhoInf >= rhoMin - 1e-9,
    detalle: `mín. ${(rhoMin * 100).toFixed(2)} %`,
  });
  requisitos.push({
    id: "positivo", articulo: "18.6.3.2",
    texto: "En la cara del nudo, momento positivo ≥ ½ del negativo",
    cumple: MnInf >= 0.5 * momentoViga(Asb, viga) - 1e-9,
    detalle: `${f1(MnInf)} t·m contra ½ · ${f1(momentoViga(Asb, viga))} t·m`,
  });

  return {
    Asup,
    Ainf,
    MnSup,
    MnInf,
    sumaVigas,
    Mnc,
    MncArriba,
    sumaColumnas,
    relacion,
    cumple: relacion >= 1.2 - 1e-9,
    corteSismico,
    corteDiseno,
    fuerzaNudo,
    cortanteColumna,
    Vj,
    phiVnNudo,
    nudoCumple: Vj <= phiVnNudo + 1e-9,
    requisitos,
    ref: { etiqueta: "normativa", fuente: "ACI 318-19, 18.7.3.2 (ΣMnc ≥ 6/5 ΣMnb), 18.6.5 (Mpr = 1.25 fy) y 18.8 (nudos)" },
  };
}

export interface Portico {
  pisos: number;
  vanos: number;
  alturaPiso: number; // m
  giroPlastico: number; // rad, capacidad de giro de cada rótula
}

export interface ResultadoMecanismo {
  cortanteVigas: number; // t, mecanismo de vigas (rótulas en vigas y base de columnas)
  cortantePiso: number; // t, mecanismo de piso en el primer nivel
  gobierna: "vigas" | "piso";
  cortanteColapso: number; // t
  desplazamientoUltimo: number; // m, desplazamiento del techo que aguanta el mecanismo que gobierna
  rotulas: number;
  ref: Referencia;
}

/**
 * Trabajo virtual con fuerzas laterales en triángulo invertido.
 * Mecanismo de vigas: rótulas en los dos extremos de cada viga y en la base de cada columna.
 * Mecanismo de piso: rótulas arriba y abajo de todas las columnas del primer nivel.
 */
export function mecanismo(p: Portico, sumaVigaPorVano: number, Mnc: number): ResultadoMecanismo {
  const h = Array.from({ length: p.pisos }, (_, i) => (i + 1) * p.alturaPiso);
  const S1 = h.reduce((t, v) => t + v, 0);
  const S2 = h.reduce((t, v) => t + v * v, 0);
  const columnas = p.vanos + 1;
  const cortanteVigas = ((p.pisos * p.vanos * sumaVigaPorVano + columnas * Mnc) * S1) / S2;
  const cortantePiso = (2 * columnas * Mnc) / p.alturaPiso;
  const gobierna = cortanteVigas <= cortantePiso ? "vigas" : "piso";
  const H = p.pisos * p.alturaPiso;
  return {
    cortanteVigas,
    cortantePiso,
    gobierna,
    cortanteColapso: Math.min(cortanteVigas, cortantePiso),
    desplazamientoUltimo: p.giroPlastico * (gobierna === "vigas" ? H : p.alturaPiso),
    rotulas: gobierna === "vigas" ? 2 * p.pisos * p.vanos + columnas : 2 * columnas,
    ref: { etiqueta: "didactica", fuente: "Mecanismos de colapso por trabajo virtual, fuerzas en triángulo invertido" },
  };
}

// Caso del curso (Día 4)
export const VIGA_CURSO: Viga = { b: 30, h: 50, recubrimiento: 6, fc: 280, fy: 4200, luzLibre: 5.65, acerosLosa: 0 };
export const ARMADO_PLANOS: ArmadoViga = { nSup: 4, vSup: 5, nInf: 3, vInf: 5 };
export const ARMADO_OBRA: ArmadoViga = { nSup: 4, vSup: 6, nInf: 3, vInf: 6 };
export const COLUMNA_CURSO: SeccionColumna = { b: 35, h: 35, recubrimiento: 6, varilla: 5, barrasPorCara: 3, barrasIntermedias: 1, fc: 280, fy: 4200 };
export const PORTICO_CURSO: Portico = { pisos: 3, vanos: 2, alturaPiso: 3.5, giroPlastico: 0.02 };
