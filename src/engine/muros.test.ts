import { describe, expect, it } from "vitest";
import { analizarMuro, MURO_CURSO } from "./muros";

// Valores del caso del curso (Día 5), calculados aparte en Python
describe("Muro del curso: 3.0 m × 10 cm, f'c 210, P = 30 t, M = 56 t·m", () => {
  it("la esquina llega a 47.3 kg/cm², 113 % de 0.2 f'c = 42", () => {
    const r = analizarMuro(MURO_CURSO);
    expect(r.limite).toBeCloseTo(42, 6);
    expect(r.sMax).toBeCloseTo(47.3, 1);
    expect(r.relacion).toBeCloseTo(1.13, 2);
    expect(r.requiereBorde).toBe(true);
  });
  it("los últimos ≈ 21 cm pasan el límite", () => {
    expect(analizarMuro(MURO_CURSO).zonaExcede).toBeCloseTo(0.21, 2);
  });
  it("con una cangrejera de 15 cm sube a 53.6 kg/cm² (128 %)", () => {
    const r = analizarMuro({ ...MURO_CURSO, cangrejera: 0.15 });
    expect(r.sMax).toBeCloseTo(53.6, 1);
    expect(r.relacion).toBeCloseTo(1.28, 2);
  });
  it("espesor mínimo del borde especial: 2.5 m / 16 = 15.6 cm; 10 cm no cumple; esbeltez 25", () => {
    const r = analizarMuro(MURO_CURSO);
    expect(r.espesorMinimoBorde * 100).toBeCloseTo(15.6, 1);
    expect(r.espesorOk).toBe(false);
    expect(r.esbeltez).toBeCloseTo(25, 6);
  });
  it("con menos momento no requiere borde", () => {
    expect(analizarMuro({ ...MURO_CURSO, M: 30 }).requiereBorde).toBe(false);
  });
});

describe("Muro: signo del momento, lado de la cangrejera y fin del borde", () => {
  it("momento negativo comprime el extremo izquierdo con el mismo valor", () => {
    const r = analizarMuro({ ...MURO_CURSO, M: -56 });
    expect(r.extremo).toBe("izquierda");
    expect(r.sMax).toBeCloseTo(47.3, 1);
    expect(r.zonaExcede).toBeCloseTo(0.21, 2);
  });
  it("cangrejera en el extremo traccionado casi no cambia la compresión máxima", () => {
    const opuesta = analizarMuro({ ...MURO_CURSO, cangrejera: 0.15, ladoCangrejera: "izquierda" });
    const comprimida = analizarMuro({ ...MURO_CURSO, cangrejera: 0.15 });
    expect(opuesta.sMax).toBeLessThan(comprimida.sMax);
  });
  it("el borde puede terminar donde σ < 0.15 f'c: zona más larga que la de 0.2 f'c", () => {
    const r = analizarMuro(MURO_CURSO);
    expect(r.limiteFin).toBeCloseTo(31.5, 6);
    expect(r.zonaContinua).toBeGreaterThan(r.zonaExcede);
  });
  it("largo del borde con c = 0.9 m: máx(0.9 − 0.3, 0.45) = 0.6 m", () => {
    expect(analizarMuro({ ...MURO_CURSO, c: 0.9 }).largoBorde).toBeCloseTo(0.6, 6);
  });
});

describe("Muro: alma y cortante (18.10.2 y 18.10.4)", () => {
  const req = (r: ReturnType<typeof analizarMuro>, id: string) => r.requisitos.find((q) => q.id === id)!;
  it("malla No. 3 @ 20 en 10 cm: ρ = 0.355 %, cumple 0.25 %", () => {
    const r = analizarMuro({ ...MURO_CURSO, Vu: 20 });
    expect(r.rho).toBeCloseTo(0.00355, 5);
    expect(req(r, "rho").cumple).toBe(true);
  });
  it("hw/lw ≥ 2 exige dos capas", () => {
    expect(req(analizarMuro({ ...MURO_CURSO, hw: 7.5 }), "capas").cumple).toBe(false);
    expect(req(analizarMuro({ ...MURO_CURSO, hw: 7.5, mallaCapas: 2 }), "capas").cumple).toBe(true);
  });
  it("cortante: φVn = 0.75 · 3000 (0.8 √210 + 0.00355 · 4200) / 1000 = 59.6 t", () => {
    const r = analizarMuro({ ...MURO_CURSO, Vu: 20 });
    expect(r.phiVn).toBeCloseTo(0.75 * 3000 * (0.8 * Math.sqrt(210) + 0.00355 * 4200) / 1000, 0);
    expect(req(r, "cortante").cumple).toBe(true);
    expect(req(analizarMuro(MURO_CURSO), "cortante").cumple).toBeNull(); // sin Vu: pendiente
  });
  it("espesor mínimo del muro: máx(10, 250/25) = 10 cm; 8 cm no cumple", () => {
    expect(req(analizarMuro(MURO_CURSO), "espesor-muro").cumple).toBe(true);
    expect(req(analizarMuro({ ...MURO_CURSO, t: 0.08 }), "espesor-muro").cumple).toBe(false);
  });
});
