import { describe, expect, it } from "vitest";
import { ARMADO_OBRA, ARMADO_PLANOS, COLUMNA_CURSO, mecanismo, momentoNominalColumna, PORTICO_CURSO, revisarNudo, VIGA_CURSO } from "./marcos";

// Valores del caso del curso (Día 4), calculados aparte en Python
describe("Nudo interior del curso: viga 30 × 50, columna 35 × 35 con 8 No. 5, P = 80 t", () => {
  const planos = revisarNudo(VIGA_CURSO, ARMADO_PLANOS, COLUMNA_CURSO, 80, "interior");
  const obra = revisarNudo(VIGA_CURSO, ARMADO_OBRA, COLUMNA_CURSO, 80, "interior");

  it("momentos de viga: 13.86 + 10.54 = 24.4 t·m (planos) y 34.4 t·m (No. 6)", () => {
    expect(planos.MnSup).toBeCloseTo(13.86, 1);
    expect(planos.MnInf).toBeCloseTo(10.54, 1);
    expect(planos.sumaVigas).toBeCloseTo(24.4, 1);
    expect(obra.sumaVigas).toBeCloseTo(34.36, 1);
  });
  it("columna: Mn ≈ 16.2 t·m con P = 80 t", () => {
    expect(momentoNominalColumna(COLUMNA_CURSO, 80)).toBeCloseTo(16.2, 0);
  });
  it("relación columna/viga: 1.33 cumple; 0.94 con No. 6 no cumple", () => {
    expect(planos.relacion).toBeCloseTo(1.33, 1);
    expect(planos.cumple).toBe(true);
    expect(obra.relacion).toBeCloseTo(0.94, 1);
    expect(obra.cumple).toBe(false);
  });
  it("corte sísmico +40 % y fuerza en el nudo +44 %", () => {
    expect(obra.corteSismico / planos.corteSismico).toBeCloseTo(1.4, 1);
    // nudo interior: 1.25 fy (4 + 3 No. 5) = 1.25 × 4200 × 13.86 cm² = 72.8 t
    expect(planos.fuerzaNudo).toBeCloseTo(72.77, 1);
    expect(obra.fuerzaNudo / planos.fuerzaNudo).toBeCloseTo(1.44, 2);
  });
  it("nudo exterior: solo el acero de una cara", () => {
    const ext = revisarNudo(VIGA_CURSO, ARMADO_PLANOS, COLUMNA_CURSO, 80, "exterior");
    expect(ext.fuerzaNudo).toBeCloseTo(41.58, 1);
  });
  it("el acero de losa también suma a la viga", () => {
    const conLosa = revisarNudo({ ...VIGA_CURSO, acerosLosa: 4 }, ARMADO_PLANOS, COLUMNA_CURSO, 80, "interior");
    expect(conLosa.relacion).toBeLessThan(planos.relacion);
  });
});

describe("Mecanismo de colapso del pórtico del curso (3 niveles, 2 vanos)", () => {
  const Mc = 16.2;
  it("con el armado de planos gobierna el mecanismo de vigas (23.9 t)", () => {
    const r = mecanismo(PORTICO_CURSO, 24.4, Mc);
    expect(r.cortanteVigas).toBeCloseTo(23.88, 1);
    expect(r.gobierna).toBe("vigas");
    expect(r.rotulas).toBe(15);
  });
  it("con No. 6 gobierna el piso blando (27.8 t) y el desplazamiento baja a un tercio", () => {
    const a = mecanismo(PORTICO_CURSO, 24.4, Mc);
    const b = mecanismo(PORTICO_CURSO, 34.36, Mc);
    expect(b.cortanteVigas).toBeCloseTo(31.19, 1);
    expect(b.cortantePiso).toBeCloseTo(27.77, 1);
    expect(b.gobierna).toBe("piso");
    expect(b.rotulas).toBe(6);
    expect(b.desplazamientoUltimo / a.desplazamientoUltimo).toBeCloseTo(1 / 3, 6);
  });
});

describe("Detalles del nudo y de la viga (ACI 318-19, 18.6 y 18.8)", () => {
  const req = (r: ReturnType<typeof revisarNudo>, id: string) => r.requisitos.find((x) => x.id === id)!;
  const planos = revisarNudo(VIGA_CURSO, ARMADO_PLANOS, COLUMNA_CURSO, 80, "interior");
  const obra = revisarNudo(VIGA_CURSO, ARMADO_OBRA, COLUMNA_CURSO, 80, "interior");

  it("20 db: No. 5 cabe en 35 cm (31.8 cm); No. 6 no (38.2 cm)", () => {
    expect(req(planos, "20db").cumple).toBe(true);
    expect(req(obra, "20db").cumple).toBe(false);
  });
  it("cortante del nudo confinado en 4 caras: φVn = 0.85 · 5.3 √280 · 35² = 92.3 t", () => {
    expect(planos.phiVnNudo).toBeCloseTo(92.3, 0);
    expect(planos.Vj).toBeLessThan(planos.fuerzaNudo);
    expect(planos.nudoCumple).toBe(true);
  });
  it("la columna de arriba con menos carga baja ΣMnc", () => {
    const r = revisarNudo(VIGA_CURSO, ARMADO_PLANOS, COLUMNA_CURSO, 80, "interior", { PArriba: 40 });
    expect(r.MncArriba).toBeLessThan(r.Mnc);
    expect(r.relacion).toBeLessThan(planos.relacion);
  });
  it("corte de diseño suma la gravedad: Ve = sísmico + wu ln / 2", () => {
    const r = revisarNudo(VIGA_CURSO, ARMADO_PLANOS, COLUMNA_CURSO, 80, "interior", { wu: 3 });
    expect(r.corteDiseno).toBeCloseTo(r.corteSismico + (3 * 5.65) / 2, 6);
  });
  it("viga: cuantías y positivo ≥ ½ negativo cumplen en el caso del curso", () => {
    expect(req(planos, "rho-max").cumple).toBe(true);
    expect(req(planos, "rho-min").cumple).toBe(true);
    expect(req(planos, "positivo").cumple).toBe(true);
    const r = revisarNudo(VIGA_CURSO, { nSup: 4, vSup: 6, nInf: 2, vInf: 3 }, COLUMNA_CURSO, 80, "interior");
    expect(req(r, "positivo").cumple).toBe(false);
  });
  it("nudo exterior revisa el anclaje con gancho en lugar de 20 db", () => {
    const ext = revisarNudo(VIGA_CURSO, ARMADO_OBRA, COLUMNA_CURSO, 80, "exterior");
    expect(ext.requisitos.some((x) => x.id === "ldh")).toBe(true);
    expect(ext.requisitos.some((x) => x.id === "20db")).toBe(false);
  });
});
