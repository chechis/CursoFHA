import { describe, expect, it } from "vitest";
import { ashMinimo, revisarRefuerzo, soHx, type DatosColumna } from "./refuerzoColumna";

// Columna del curso: 40 × 40, 8 No. 6, estribo No. 3, Pu = 215 t (> 0.3 Ag f'c = 134.4 t)
const curso: DatosColumna = {
  b: 40, h: 40, lu: 270, fc: 280, fy: 4200, fyt: 4200, recubrimiento: 4, Pu: 215,
  nBarras: 8, varilla: 6, sepLibre: 12.2, distSinSoporte: 0, traslapeCentral: true,
  estribo: 3, gancho: 135, extGancho: 7.5, s: 15, lo: 50, so: 10, hx: 15, ramasB: 3, ramasH: 3,
};
const estado = (marco: Parameters<typeof revisarRefuerzo>[0], d: DatosColumna) =>
  Object.fromEntries(revisarRefuerzo(marco, d).map((r) => [r.id, r.estado]));

describe("Requisitos de refuerzo de columnas (ACI 318-19)", () => {
  it("sin datos todo queda pendiente", () => {
    for (const m of ["ordinario", "intermedio", "especial"] as const) {
      expect(revisarRefuerzo(m, {}).every((r) => r.estado === "pendiente")).toBe(true);
    }
  });

  it("so por hx (18.7.5.3): entre 10 y 15 cm", () => {
    expect(soHx(35)).toBeCloseTo(10, 6);
    expect(soHx(20)).toBeCloseTo(15, 6);
    expect(soHx(5)).toBe(15);
    expect(soHx(50)).toBe(10);
  });

  it("Ash mínimo (Tabla 18.7.5.4) del caso del curso: rige (c) por carga alta", () => {
    const r = ashMinimo({ b: 40, h: 40, recubrimiento: 4, fc: 280, fyt: 4200, Pu: 215, nBarras: 8 });
    expect(r.cargaAlta).toBe(true);
    expect(r.a).toBeCloseTo(0.01125, 5);
    expect(r.b).toBeCloseTo(0.006, 6);
    expect(r.c).toBeCloseTo(0.01333, 4);
    expect(r.requerido).toBeCloseTo(r.c, 10);
  });

  it("Ash sin carga alta: rige el mayor de (a) y (b)", () => {
    const r = ashMinimo({ b: 40, h: 40, recubrimiento: 4, fc: 280, fyt: 4200, Pu: 100, nBarras: 8 });
    expect(r.cargaAlta).toBe(false);
    expect(r.requerido).toBeCloseTo(0.01125, 5);
  });

  it("marco especial con el caso del curso", () => {
    const e = estado("especial", curso);
    expect(e["dim-min"]).toBe("cumple");
    expect(e.cuantia).toBe("cumple");
    expect(e.lo).toBe("cumple"); // mín. 45 cm
    expect(e.hx).toBe("cumple"); // carga alta: ≤ 20 cm
    expect(e.so).toBe("cumple"); // mín(10, 11.5, 15) = 10
    expect(e["ash-b"]).toBe("no-cumple"); // 3 ramas No. 3 @ 10 → 0.0067 < 0.0133
    expect(e["ash-h"]).toBe("no-cumple");
    expect(e["s-fuera"]).toBe("no-cumple"); // 15 > 6 db = 11.5
  });

  it("marco especial: so = 5 cm con No. 3 queda justo debajo; No. 4 @ 7.5 cm cumple", () => {
    expect(estado("especial", { ...curso, so: 5 })["ash-b"]).toBe("no-cumple"); // 0.01331 < 0.01333
    const e = estado("especial", { ...curso, estribo: 4, extGancho: 7.7, so: 7.5 }); // 3 × 1.27 / (7.5 × 32) = 0.0159
    expect(e["ash-b"]).toBe("cumple");
    expect(e["ash-h"]).toBe("cumple");
  });

  it("marco especial: lado menor < 30 cm y cuantía > 6 % no cumplen", () => {
    expect(estado("especial", { ...curso, b: 25 })["dim-min"]).toBe("no-cumple");
    expect(estado("especial", { ...curso, nBarras: 16, varilla: 9 }).cuantia).toBe("no-cumple"); // 6.45 %
    expect(estado("intermedio", { ...curso, nBarras: 16, varilla: 9 }).cuantia).toBe("cumple"); // ≤ 8 %
  });

  it("marco especial: traslape en el extremo no cumple (18.7.4.3)", () => {
    expect(estado("especial", { ...curso, traslapeCentral: false }).traslape).toBe("no-cumple");
  });

  it("marco ordinario: s ≤ mín(16 db, 48 dbt, lado menor) = 30.6 cm", () => {
    expect(estado("ordinario", { ...curso, s: 30 }).s).toBe("cumple");
    expect(estado("ordinario", { ...curso, s: 31 }).s).toBe("no-cumple");
    expect(estado("ordinario", { ...curso, gancho: 90, extGancho: 6 }).gancho).toBe("cumple");
  });

  it("marco intermedio: so ≤ 15.3 cm, primer estribo ≤ so/2, gancho de 135°", () => {
    expect(estado("intermedio", { ...curso, so: 15 }).so).toBe("cumple");
    expect(estado("intermedio", { ...curso, so: 16 }).so).toBe("no-cumple");
    expect(estado("intermedio", { ...curso, primerEstribo: 5 }).primer).toBe("cumple");
    expect(estado("intermedio", { ...curso, primerEstribo: 6 }).primer).toBe("no-cumple");
    expect(estado("intermedio", { ...curso, gancho: 90 }).gancho).toBe("no-cumple");
  });

  it("estribo No. 3 con longitudinal No. 11 no cumple (25.7.2.2)", () => {
    expect(estado("ordinario", { ...curso, varilla: 11 })["diam-estribo"]).toBe("no-cumple");
  });
});
