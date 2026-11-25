import { describe, expect, it } from "vitest";
import { diagramaPM, revisarDemanda, type SeccionColumna } from "./columna";
import { aceptarCilindros, aceptarNucleos } from "./aceptacion";
import { revisarCuantia } from "./cuantia";

// Columna del curso (Día 1): 40 × 40 cm, 8 No. 6, recubrimiento al centro 6 cm, fy = 4,200
const base: SeccionColumna = { b: 40, h: 40, recubrimiento: 6, varilla: 6, barrasPorCara: 3, barrasIntermedias: 1, fc: 280, fy: 4200 };

describe("Diagrama P-M (valores del curso, calculados aparte en Python)", () => {
  it("compresión máxima de diseño con f'c 280 y 210", () => {
    // Po = 0.85 f'c (Ag − Ast) + fy Ast ; φPn,max = 0.80 · 0.65 · Po
    expect(diagramaPM(base).phiPnMax).toBeCloseTo(245.0, 0);
    expect(diagramaPM({ ...base, fc: 210 }).phiPnMax).toBeCloseTo(196.2, 0);
  });
  it("Po a mano: 471.1 t", () => {
    const Po = (0.85 * 280 * (1600 - 22.8) + 4200 * 22.8) / 1000;
    expect(diagramaPM(base).Po).toBeCloseTo(Po, 3);
  });
  it("flexión pura casi no cambia al bajar f'c (≈ 13.6 → 13.2 t·m)", () => {
    expect(diagramaPM(base).phiMo).toBeGreaterThan(13.3);
    expect(diagramaPM(base).phiMo).toBeLessThan(13.9);
    expect(diagramaPM({ ...base, fc: 210 }).phiMo).toBeGreaterThan(12.9);
    expect(diagramaPM({ ...base, fc: 210 }).phiMo).toBeLessThan(13.5);
  });
  it("cuantía 8 No. 6 en 40 × 40 = 1.43 %", () => {
    expect(diagramaPM(base).cuantia).toBeCloseTo(0.01425, 4);
  });
  it("columna A (Pu 215 t, Mu 5 t·m) cumple con 280 y no con 210", () => {
    expect(revisarDemanda(diagramaPM(base), 215, 5).cumple).toBe(true);
    expect(revisarDemanda(diagramaPM({ ...base, fc: 210 }), 215, 5).cumple).toBe(false);
  });
  it("columnas B y C cumplen con 210", () => {
    const d = diagramaPM({ ...base, fc: 210 });
    expect(revisarDemanda(d, 150, 10).cumple).toBe(true);
    expect(revisarDemanda(d, 60, 12).cumple).toBe(true);
  });
});

describe("Aceptación de cilindros (ACI 318-19, 26.12.3.1)", () => {
  it("cumple con ensayos sobre f'c", () => {
    expect(aceptarCilindros(280, [290, 285, 300, 295]).cumple).toBe(true);
  });
  it("falla el criterio individual con f'c − 35", () => {
    const r = aceptarCilindros(280, [290, 240, 300]);
    expect(r.limiteIndividual).toBe(245);
    expect(r.criterioB).toBe(false);
  });
  it("falla el promedio móvil aunque ningún ensayo sea muy bajo", () => {
    const r = aceptarCilindros(280, [270, 275, 280]);
    expect(r.criterioA).toBe(false);
    expect(r.criterioB).toBe(true);
  });
  it("f'c > 350 usa 0.90 f'c como límite individual", () => {
    expect(aceptarCilindros(420, [430]).limiteIndividual).toBeCloseTo(378, 6);
  });
  it("el caso del curso (210 contra 280) no cumple", () => {
    expect(aceptarCilindros(280, [210, 210, 210]).cumple).toBe(false);
  });
});

describe("Aceptación de núcleos (ACI 318-19, 26.12.6.1)", () => {
  it("promedio ≥ 0.85 f'c y ninguno < 0.75 f'c", () => {
    expect(aceptarNucleos(280, [245, 240, 250]).cumple).toBe(true);
  });
  it("un núcleo bajo 0.75 f'c no cumple", () => {
    expect(aceptarNucleos(280, [260, 205, 260]).cumple).toBe(false);
  });
  it("menos de 3 núcleos no permite aceptar", () => {
    expect(aceptarNucleos(280, [280, 280]).cumple).toBe(false);
  });
});

describe("Cuantía (ACI 318-19, 10.6.1.1 y 18.7.4.1)", () => {
  it("zonas", () => {
    expect(revisarCuantia(0.008).zona).toBe("baja");
    expect(revisarCuantia(0.0143).zona).toBe("sana");
    expect(revisarCuantia(0.05).cumpleSismica).toBe(true);
    expect(revisarCuantia(0.07).cumpleSismica).toBe(false);
    expect(revisarCuantia(0.07).cumpleGeneral).toBe(true);
  });
});
