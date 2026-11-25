import { describe, expect, it } from "vitest";
import { analizarPilotes, analizarZapata, capacidadPilote, PERFIL_ESTUDIO, PERFIL_REAL, SUELOS_ZAPATA } from "./cimentacion";

// Valores del caso del curso (Día 3)
const zap = { B: 2.2, L: 2.2, P: 80, M: 12, descentramiento: 0, qAdm: 25, ks: 4000 };

describe("Zapata del curso: 2.2 × 2.2 m, P = 80 t, M = 12 t·m", () => {
  it("presión de 9.8 a 23.3 t/m² y 93 % de la capacidad del suelo firme", () => {
    const r = analizarZapata(zap);
    expect(r.qMax).toBeCloseTo(23.3, 1);
    expect(r.qMin).toBeCloseTo(9.8, 1);
    expect(r.utilizacion).toBeCloseTo(0.93, 2);
    expect(r.cumple).toBe(true);
    expect(r.dentroTercio).toBe(true);
  });
  it("sobre relleno: ≈ 230 % y asentamiento ×4 (4.1 → 16.5 mm)", () => {
    const firme = analizarZapata(zap);
    const relleno = analizarZapata({ ...zap, ...SUELOS_ZAPATA.relleno });
    expect(relleno.utilizacion).toBeCloseTo(2.33, 1);
    expect(relleno.cumple).toBe(false);
    expect(firme.asentamiento).toBeCloseTo(4.1, 1);
    expect(relleno.asentamiento).toBeCloseTo(16.5, 1);
  });
  it("columna descentrada 10 cm: la presión sube a 27.8 t/m² y ya no cumple", () => {
    const r = analizarZapata({ ...zap, descentramiento: 0.1 });
    expect(r.qMax).toBeCloseTo(27.8, 1);
    expect(r.cumple).toBe(false);
  });
  it("fuera del tercio central la base se despega y la presión se concentra", () => {
    const r = analizarZapata({ ...zap, M: 40 }); // e = 0.5 m > B/6 = 0.367 m
    expect(r.dentroTercio).toBe(false);
    expect(r.qMin).toBe(0);
    expect(r.largoContacto).toBeCloseTo(1.8, 6);
    expect(r.qMax).toBeCloseTo((2 * 80) / (2.2 * 1.8), 6);
  });
  it("e ≥ B/2: no hay equilibrio", () => {
    expect(analizarZapata({ ...zap, M: 90 }).vuelca).toBe(true);
  });
});

describe("Pilotes del curso: Ø 0.60 m, 4 pilotes, 300 t", () => {
  const p = { D: 0.6, L: 12, FS: 2.5, nPilotes: 4, cargaTotal: 300 };
  it("según el estudio: ≈ 85 t por pilote, cumple con 75 t", () => {
    const r = analizarPilotes(PERFIL_ESTUDIO, p);
    expect(r.Qadm).toBeCloseTo(84.8, 0);
    expect(r.demanda).toBe(75);
    expect(r.cumple).toBe(true);
  });
  it("con el suelo real y 12 m: ≈ 25 t, harían falta 12 pilotes", () => {
    const r = analizarPilotes(PERFIL_REAL, p);
    expect(r.Qadm).toBeCloseTo(25.2, 0);
    expect(r.cumple).toBe(false);
    expect(r.pilotesNecesarios).toBe(12);
  });
  it("con el suelo real y 18 m: ≈ 79 t, cumple", () => {
    expect(capacidadPilote(PERFIL_REAL, 0.6, 18, 2.5).Qadm).toBeCloseTo(78.8, 0);
  });
  it("longitud mínima por capacidad con el suelo real: 17.5 m", () => {
    expect(analizarPilotes(PERFIL_REAL, p).longitudNecesaria).toBe(17.5);
  });
});

describe("Zapata: peso propio, lado de la presión y volteo", () => {
  it("Df = 1.5 m suma 14.5 t (2.2 × 2.2 × 1.5 × 2.0) y sube la presión", () => {
    const r = analizarZapata({ ...zap, Df: 1.5 });
    expect(r.pesoPropio).toBeCloseTo(14.52, 2);
    expect(r.Pt).toBeCloseTo(94.52, 2);
    expect(r.qMax).toBeGreaterThan(analizarZapata(zap).qMax);
  });
  it("sin Df da los mismos valores del curso", () => {
    expect(analizarZapata({ ...zap, Df: 0 }).qMax).toBeCloseTo(23.3, 1);
  });
  it("columna corrida a la izquierda: la presión mayor queda a la izquierda", () => {
    expect(analizarZapata(zap).ladoMax).toBe("derecha");
    expect(analizarZapata({ ...zap, M: 0, descentramiento: -0.1 }).ladoMax).toBe("izquierda");
  });
  it("FS al volteo = (P · B/2) / M", () => {
    expect(analizarZapata(zap).FSvolteo).toBeCloseTo((80 * 1.1) / 12, 6);
  });
});

describe("Pilotes: fricción negativa, empotramiento y bordes del perfil", () => {
  const p = { D: 0.6, L: 18, FS: 2.5, nPilotes: 4, cargaTotal: 300 };
  it("16 m de arcilla blanda que se asienta: la arcilla deja de sostener y arrastra 75 t", () => {
    const sin = analizarPilotes(PERFIL_REAL, p);
    const con = analizarPilotes(PERFIL_REAL, { ...p, hNegativa: 16 });
    expect(con.Qneg).toBeCloseTo(2.5 * Math.PI * 0.6 * 16, 6); // 75.4 t
    expect(con.Qadm).toBeLessThan(sin.Qadm);
    expect(con.demanda).toBeCloseTo(75 + con.Qneg, 6);
    expect(con.cumple).toBe(false);
  });
  it("empotramiento de la punta ≥ 3D: 2 m en la arena con D = 0.6 cumple; 0.5 m no", () => {
    expect(analizarPilotes(PERFIL_REAL, p).empotramientoOk).toBe(true); // 18 − 16 = 2 m ≥ 1.8 m
    const r = analizarPilotes(PERFIL_REAL, { ...p, L: 16.5 });
    expect(r.empotramiento).toBeCloseTo(0.5, 6);
    expect(r.empotramientoOk).toBe(false);
  });
  it("pilote más largo que el perfil: se avisa", () => {
    expect(analizarPilotes(PERFIL_REAL, { ...p, L: 25 }).fueraDePerfil).toBe(true);
    expect(analizarPilotes(PERFIL_REAL, p).fueraDePerfil).toBe(false);
  });
  it("perfil sin capacidad: pilotes necesarios = null, no infinito", () => {
    const nulo = [{ nombre: "Lodo", espesor: 20, fs: 0, qp: 0 }];
    expect(analizarPilotes(nulo, p).pilotesNecesarios).toBeNull();
  });
});
