import { describe, expect, it } from "vitest";
import { analizarPlanta, columnaCorta, columnasCortas, factorAx, PLANTA_CURSO, type Planta } from "./planta";

// Valores del caso del curso (Día 2), calculados aparte en Python con E = 2.53e6 t/m²
const conMuro: Planta = { ...PLANTA_CURSO, muros: [{ dir: "x", eje: 0, vano: 0 }] };
const conMuroYHueco: Planta = { ...conMuro, huecos: [{ i: 2, j: 2, fraccion: 0.5 }] };

describe("Planta del curso", () => {
  it("original: CM y CR en el centro, sin torsión", () => {
    const r = analizarPlanta(PLANTA_CURSO);
    expect(r.CM[0]).toBeCloseTo(9, 6);
    expect(r.CR[1]).toBeCloseTo(9, 6);
    expect(r.X.relacion).toBeCloseTo(1.0, 3);
    expect(r.X.relacionAccidental).toBeCloseTo(1.09, 2);
    expect(r.modos[0].T).toBeCloseTo(0.278, 2);
  });
  it("con muro: el CR se mueve 2.68 m y la torsión pasa a irregular", () => {
    const r = analizarPlanta(conMuro);
    expect(r.CR[1]).toBeCloseTo(6.32, 1);
    expect(r.ey).toBeCloseTo(2.68, 1);
    expect(r.X.relacion).toBeCloseTo(1.277, 2);
    expect(r.X.relacionAccidental).toBeCloseTo(1.359, 2);
    expect(r.X.clasificacion).toBe("irregular");
    expect(r.X.cortanteMuros).toBeGreaterThan(22);
    expect(r.X.cortanteMuros).toBeLessThan(25);
    expect(r.X.bordes[0]).toBeCloseTo(3.27, 1);
    expect(r.X.bordes[1]).toBeCloseTo(5.77, 1);
  });
  it("con muro y hueco: el CM se acerca al muro y la excentricidad baja a 2.24 m", () => {
    const r = analizarPlanta(conMuroYHueco);
    expect(r.CM[0]).toBeCloseTo(8.65, 1);
    expect(r.CM[1]).toBeCloseTo(8.56, 1);
    expect(r.ey).toBeCloseTo(2.24, 1);
    expect(r.X.relacion).toBeCloseTo(1.234, 2);
  });
  it("el modo en X se mezcla con el giro (≈ 82 % / 18 %)", () => {
    const r = analizarPlanta(conMuro);
    const mx = r.modos.find((m) => m.x > 50)!;
    expect(mx.x).toBeCloseTo(82, -1);
    expect(mx.giro).toBeCloseTo(18, -1);
  });
  it("dos muros simétricos devuelven el CR al centro", () => {
    const r = analizarPlanta({ ...PLANTA_CURSO, muros: [{ dir: "x", eje: 0, vano: 0 }, { dir: "x", eje: 3, vano: 2 }] });
    expect(r.CR[1]).toBeCloseTo(9, 6);
    expect(r.X.relacion).toBeCloseTo(1.0, 3);
  });
});

describe("Torsión: Ax y promedio algebraico", () => {
  it("Ax = (r / 1.2)², entre 1 y 3", () => {
    expect(factorAx(1.0)).toBe(1);
    expect(factorAx(1.359)).toBeCloseTo(1.283, 3);
    expect(factorAx(2.5)).toBe(3);
  });
  it("con muros fuertes en un solo borde la relación es extrema y Ax > 1", () => {
    const r = analizarPlanta({ ...PLANTA_CURSO, muros: [0, 1, 2].map((v) => ({ dir: "x" as const, eje: 0, vano: v })), tMuro: 0.2, Em: 3e5 });
    const [b0, b1] = r.X.bordes;
    expect(r.X.relacion).toBeCloseTo(Math.max(Math.abs(b0), Math.abs(b1)) / Math.abs((b0 + b1) / 2), 10);
    expect(r.X.clasificacion).toBe("extrema");
    expect(r.X.Ax).toBeGreaterThan(1);
  });
});

describe("Antepechos en la planta", () => {
  const ant = (alt: number): Planta => ({ ...PLANTA_CURSO, muros: [{ dir: "x", eje: 0, vano: 0, altura: alt }] });
  it("un antepecho de 1.2 m en 3.5 m hace sus 2 columnas 3.5 veces más rígidas en X", () => {
    const c = columnasCortas(ant(1.2 / 3.5));
    expect(c.get("0,0")!.fx).toBeCloseTo(3.52, 2);
    expect(c.get("1,0")!.fx).toBeCloseTo(3.52, 2);
    expect(c.get("0,0")!.fy).toBe(1);
  });
  it("mueve el CR hacia el antepecho, menos que un muro completo", () => {
    const rA = analizarPlanta(ant(1.2 / 3.5)), rM = analizarPlanta(conMuro);
    expect(rA.CR[1]).toBeLessThan(9 - 0.5);
    expect(rA.CR[1]).toBeGreaterThan(rM.CR[1]);
    expect(rA.X.relacion).toBeGreaterThan(1.05);
    expect(rA.X.cortanteMuros).toBe(0);
  });
  it("medio hueco: la mitad elegida cambia el CM", () => {
    const arriba = analizarPlanta({ ...PLANTA_CURSO, huecos: [{ i: 1, j: 1, fraccion: 0.5, lado: "arriba" }] });
    const abajo = analizarPlanta({ ...PLANTA_CURSO, huecos: [{ i: 1, j: 1, fraccion: 0.5, lado: "abajo" }] });
    expect(arriba.CM[1]).toBeLessThan(9);
    expect(abajo.CM[1]).toBeGreaterThan(9);
  });
});

describe("Columna corta", () => {
  it("3.5 m con antepecho de 1.2 m: 3.5 veces más rígida, cortante +52 %", () => {
    const c = columnaCorta(3.5, 1.2);
    expect(c.libre).toBeCloseTo(2.3, 6);
    expect(c.rigidez).toBeCloseTo(3.52, 2);
    expect(c.cortante).toBeCloseTo(1.52, 2);
  });
});
