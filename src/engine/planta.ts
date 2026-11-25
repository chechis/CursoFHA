import type { Referencia } from "./tipos";

/**
 * Planta de un nivel con diafragma rígido (modelo didáctico del Día 2).
 * Columnas en todas las intersecciones de la cuadrícula, muros de mampostería en vanos
 * escogidos y huecos de losa. Unidades: m, t, s.
 */
export interface Muro {
  dir: "x" | "y"; // "x": muro sobre un eje horizontal, resiste fuerza en X; "y": sobre un eje vertical, resiste en Y
  eje: number; // índice del eje de la cuadrícula sobre el que está (0..ny para dir x; 0..nx para dir y)
  vano: number; // índice del vano a lo largo del eje
  altura?: number; // fracción de la altura del piso (1 = muro completo); < 1 es un antepecho que acorta las dos columnas del tramo
}

export interface Hueco {
  i: number; // vano en X
  j: number; // vano en Y
  fraccion: 0.5 | 1; // medio vano o vano completo
  lado?: "arriba" | "abajo"; // qué mitad (en Y) ocupa el medio vano; sin dato: la mitad hacia el borde exterior
}

export interface Planta {
  nx: number; // vanos en X
  ny: number; // vanos en Y
  Lx: number; // luz de cada vano en X (m)
  Ly: number; // luz de cada vano en Y (m)
  h: number; // altura del piso (m)
  bCol: number; // lado de la columna cuadrada (m)
  fc: number; // kg/cm²
  carga: number; // peso por área de losa (t/m²)
  muros: Muro[];
  huecos: Hueco[];
  tMuro: number; // espesor del muro (m)
  Em: number; // módulo de la mampostería (t/m²)
}

export interface Modo {
  T: number; // período (s)
  x: number; // % de masa en X
  y: number; // % de masa en Y
  giro: number; // % de masa en giro
}

export interface RespuestaDireccion {
  bordes: [number, number]; // desplazamiento de los dos bordes (mm por cada 100 t)
  relacion: number; // Δmáx/Δprom sin torsión accidental
  relacionAccidental: number; // con ±5 % de torsión accidental, la peor
  clasificacion: "regular" | "irregular" | "extrema";
  Ax: number; // amplificación de la torsión accidental (1.0 a 3.0)
  cortanteMuros: number; // % del cortante que toman los muros
}

export interface ResultadoPlanta {
  CM: [number, number];
  CR: [number, number];
  ex: number; // excentricidad en X (m)
  ey: number; // excentricidad en Y (m)
  modos: Modo[];
  X: RespuestaDireccion;
  Y: RespuestaDireccion;
  kColumna: number; // t/m
  kMuro: number; // t/m (muro completo de un vano en X)
  ref: Referencia;
}

const G = 9.81;

export const PLANTA_CURSO: Planta = {
  nx: 3, ny: 3, Lx: 6, Ly: 6, h: 3.5, bCol: 0.4, fc: 280, carga: 1.0,
  muros: [], huecos: [], tMuro: 0.14, Em: 1e5,
};

/** Rigidez lateral de una columna empotrada en ambos extremos, con 0.7 Ig (t/m). */
export function rigidezColumna(p: Planta): number {
  const E = 15100 * Math.sqrt(p.fc) * 10; // kg/cm² → t/m²
  const I = (0.7 * p.bCol ** 4) / 12;
  return (12 * E * I) / p.h ** 3;
}

/** Rigidez en su plano de un muro de mampostería empotrado arriba y abajo, con flexión y corte (t/m). */
export function rigidezMuro(L: number, p: Planta): number {
  const I = (p.tMuro * L ** 3) / 12, A = p.tMuro * L, Gm = 0.4 * p.Em;
  return 1 / (p.h ** 3 / (12 * p.Em * I) + (1.2 * p.h) / (Gm * A));
}

/** Mitad que ocupa un medio hueco: la elegida o, por defecto, la que da al borde exterior en Y. */
export function mitadArriba(hu: Hueco, p: Planta): boolean {
  if (hu.lado) return hu.lado === "arriba";
  return (hu.j + 0.5) * p.Ly >= (p.ny * p.Ly) / 2;
}

/** Columnas acortadas por antepechos: factor de rigidez (H/libre)³ por columna y dirección. */
export function columnasCortas(p: Planta): Map<string, { fx: number; fy: number }> {
  const out = new Map<string, { fx: number; fy: number }>();
  const marcar = (i: number, j: number, dir: "x" | "y", alt: number) => {
    const f = (1 / Math.max(0.1, 1 - alt)) ** 3;
    const k = `${i},${j}`;
    const c = out.get(k) ?? { fx: 1, fy: 1 };
    if (dir === "x") c.fx = Math.max(c.fx, f);
    else c.fy = Math.max(c.fy, f);
    out.set(k, c);
  };
  for (const m of p.muros) {
    const alt = m.altura ?? 1;
    if (alt >= 1 || alt <= 0) continue;
    // un antepecho sobre un eje en X restringe a sus dos columnas cuando se mueven en X
    if (m.dir === "x") { marcar(m.vano, m.eje, "x", alt); marcar(m.vano + 1, m.eje, "x", alt); }
    else { marcar(m.eje, m.vano, "y", alt); marcar(m.eje, m.vano + 1, "y", alt); }
  }
  return out;
}

/** Rectángulos de masa: la losa completa menos los huecos (área negativa). */
function rectangulos(p: Planta) {
  const W = p.nx * p.Lx, H = p.ny * p.Ly;
  const r: { a: number; x: number; y: number; bx: number; by: number }[] = [{ a: W * H, x: W / 2, y: H / 2, bx: W, by: H }];
  for (const hu of p.huecos) {
    const x0 = hu.i * p.Lx, y0 = hu.j * p.Ly;
    if (hu.fraccion === 1) r.push({ a: -p.Lx * p.Ly, x: x0 + p.Lx / 2, y: y0 + p.Ly / 2, bx: p.Lx, by: p.Ly });
    else {
      // medio vano, la mitad más lejana al centro de la planta en Y
      const arriba = mitadArriba(hu, p);
      const yc = arriba ? y0 + (3 * p.Ly) / 4 : y0 + p.Ly / 4;
      r.push({ a: (-p.Lx * p.Ly) / 2, x: x0 + p.Lx / 2, y: yc, bx: p.Lx, by: p.Ly / 2 });
    }
  }
  return r;
}

/** Autovalores de una matriz simétrica 3×3 por Jacobi. */
function jacobi(A: number[][]) {
  const n = 3;
  const a = A.map((f) => [...f]);
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 100; it++) {
    let p = 0, q = 1, max = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (Math.abs(a[i][j]) > max) { max = Math.abs(a[i][j]); p = i; q = j; }
    if (max < 1e-12) break;
    const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
    const c = Math.cos(th), s = Math.sin(th);
    for (let k = 0; k < n; k++) {
      const akp = a[k][p], akq = a[k][q];
      a[k][p] = c * akp - s * akq;
      a[k][q] = s * akp + c * akq;
    }
    for (let k = 0; k < n; k++) {
      const apk = a[p][k], aqk = a[q][k];
      a[p][k] = c * apk - s * aqk;
      a[q][k] = s * apk + c * aqk;
    }
    for (let k = 0; k < n; k++) {
      const vkp = v[k][p], vkq = v[k][q];
      v[k][p] = c * vkp - s * vkq;
      v[k][q] = s * vkp + c * vkq;
    }
  }
  return { valores: [a[0][0], a[1][1], a[2][2]], vectores: v };
}

function resolver3(K: number[][], f: number[]): number[] {
  const m = K.map((fila, i) => [...fila, f[i]]);
  for (let c = 0; c < 3; c++) {
    let piv = c;
    for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[piv][c])) piv = r;
    [m[c], m[piv]] = [m[piv], m[c]];
    for (let r = 0; r < 3; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j < 4; j++) m[r][j] -= k * m[c][j];
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]];
}

/** Amplificación de la torsión accidental, ASCE 7-22 12.8.4.3: Ax = (Δmáx / 1.2 Δprom)², entre 1.0 y 3.0. */
export const factorAx = (relacion: number) => Math.min(3, Math.max(1, (relacion / 1.2) ** 2));

const clasificar =(r: number): RespuestaDireccion["clasificacion"] => (r > 1.4 ? "extrema" : r > 1.2 ? "irregular" : "regular");

export function analizarPlanta(p: Planta): ResultadoPlanta {
  const W = p.nx * p.Lx, H = p.ny * p.Ly;
  // masa y centro de masa
  const rs = rectangulos(p);
  const area = rs.reduce((t, r) => t + r.a, 0);
  const M = (area * p.carga) / G;
  const xm = rs.reduce((t, r) => t + r.a * r.x, 0) / area;
  const ym = rs.reduce((t, r) => t + r.a * r.y, 0) / area;
  const J = rs.reduce((t, r) => t + ((r.a * p.carga) / G) * ((r.bx ** 2 + r.by ** 2) / 12 + (r.x - xm) ** 2 + (r.y - ym) ** 2), 0);

  // elementos resistentes (x, y, kx, ky, esMuro)
  const kc = rigidezColumna(p);
  const el: { x: number; y: number; kx: number; ky: number; muro: boolean }[] = [];
  const cortas = columnasCortas(p);
  for (let i = 0; i <= p.nx; i++)
    for (let j = 0; j <= p.ny; j++) {
      const f = cortas.get(`${i},${j}`) ?? { fx: 1, fy: 1 };
      el.push({ x: i * p.Lx, y: j * p.Ly, kx: kc * f.fx, ky: kc * f.fy, muro: false });
    }
  for (const m of p.muros) {
    if ((m.altura ?? 1) < 1) continue; // el antepecho no es muro: ya se tomó en cuenta acortando sus columnas
    if (m.dir === "x") el.push({ x: (m.vano + 0.5) * p.Lx, y: m.eje * p.Ly, kx: rigidezMuro(p.Lx, p), ky: 0, muro: true });
    else el.push({ x: m.eje * p.Lx, y: (m.vano + 0.5) * p.Ly, kx: 0, ky: rigidezMuro(p.Ly, p), muro: true });
  }
  const sumKx = el.reduce((t, e) => t + e.kx, 0), sumKy = el.reduce((t, e) => t + e.ky, 0);
  const xr = el.reduce((t, e) => t + e.ky * e.x, 0) / sumKy;
  const yr = el.reduce((t, e) => t + e.kx * e.y, 0) / sumKx;

  // matriz de rigidez en el centro de masa: grados de libertad ux, uy, giro
  const K = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const e of el) {
    const dx = e.x - xm, dy = e.y - ym;
    const ax = [1, 0, -dy], ay = [0, 1, dx];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K[i][j] += e.kx * ax[i] * ax[j] + e.ky * ay[i] * ay[j];
  }

  // modos: A = M^-1/2 K M^-1/2
  const m = [M, M, J];
  const s = m.map((v) => 1 / Math.sqrt(v));
  const A = K.map((fila, i) => fila.map((v, j) => v * s[i] * s[j]));
  const { valores, vectores } = jacobi(A);
  const orden = [0, 1, 2].sort((a, b) => valores[a] - valores[b]);
  const modos: Modo[] = orden.map((k) => {
    const phi = [0, 1, 2].map((i) => vectores[i][k] * s[i]); // forma modal real
    const mn = phi.reduce((t, v, i) => t + v * v * m[i], 0);
    const part = phi.map((v, i) => ((v * m[i]) ** 2 / mn / m[i]) * 100);
    return { T: (2 * Math.PI) / Math.sqrt(valores[k]), x: part[0], y: part[1], giro: part[2] };
  });

  // respuesta estática a 100 t en cada dirección, con y sin torsión accidental del 5 %
  const F = 100;
  const respuesta = (dir: "x" | "y"): RespuestaDireccion => {
    const largo = dir === "x" ? H : W; // dimensión perpendicular a la fuerza
    const bordesDe = (u: number[]): [number, number] =>
      dir === "x"
        ? [(u[0] - u[2] * (0 - ym)) * 1000, (u[0] - u[2] * (H - ym)) * 1000]
        : [(u[1] + u[2] * (0 - xm)) * 1000, (u[1] + u[2] * (W - xm)) * 1000];
    const caso = (excAcc: number) => {
      const f = dir === "x" ? [F, 0, -F * excAcc] : [0, F, F * excAcc];
      const u = resolver3(K, f);
      const b = bordesDe(u);
      // Δprom es el promedio algebraico de los bordes (si uno se mueve al revés, el promedio baja y la relación sube)
      const r = Math.max(Math.abs(b[0]), Math.abs(b[1])) / Math.abs((b[0] + b[1]) / 2);
      return { u, b, r };
    };
    const base = caso(0);
    const acc = Math.max(caso(0.05 * largo).r, caso(-0.05 * largo).r);
    const fuerzaMuros = el
      .filter((e) => e.muro)
      .reduce((t, e) => {
        const u = base.u;
        return t + (dir === "x" ? e.kx * (u[0] - u[2] * (e.y - ym)) : e.ky * (u[1] + u[2] * (e.x - xm)));
      }, 0);
    return { bordes: base.b, relacion: base.r, relacionAccidental: acc, clasificacion: clasificar(acc), Ax: factorAx(acc), cortanteMuros: (fuerzaMuros / F) * 100 };
  };

  return {
    CM: [xm, ym],
    CR: [xr, yr],
    ex: xm - xr,
    ey: ym - yr,
    modos,
    X: respuesta("x"),
    Y: respuesta("y"),
    kColumna: kc,
    kMuro: rigidezMuro(p.Lx, p),
    ref: { etiqueta: "didactica", fuente: "Modelo de un nivel con diafragma rígido; irregularidad torsional 1a/1b (1.2 / 1.4) de ASCE 7-22 Tabla 12.3-1 y Ax de 12.8.4.3 (ASCE 7 es la norma de referencia de AGIES NSE 3)" },
  };
}

/** Columna corta: una columna de altura H con un antepecho pegado de altura a. */
export function columnaCorta(H: number, a: number) {
  const libre = Math.max(0.1, H - a);
  return {
    libre,
    rigidez: (H / libre) ** 3, // veces más rígida (empotrada–empotrada, solo flexión)
    cortante: H / libre, // veces más cortante para desarrollar el mismo momento
    ref: { etiqueta: "didactica", fuente: "Rigidez ∝ 1/h³ y cortante = 2M/h, columna empotrada en ambos extremos" } as Referencia,
  };
}
