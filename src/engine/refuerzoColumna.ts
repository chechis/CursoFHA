import { AREA_VARILLA, DIAMETRO_VARILLA } from "./tipos";

/**
 * Requisitos de refuerzo longitudinal y transversal de columnas rectangulares con estribos,
 * según el tipo de marco (ACI 318-19). Unidades: cm, kg/cm² y t.
 *
 * Cada dato es opcional: lo que el inspector aún no ha medido queda como "pendiente".
 */

export type TipoMarco = "ordinario" | "intermedio" | "especial";

export const MARCOS: { id: TipoMarco; nombre: string; capitulo: string }[] = [
  { id: "ordinario", nombre: "Marco ordinario", capitulo: "Cap. 10 y 25 (sin detallado sísmico especial)" },
  { id: "intermedio", nombre: "Marco intermedio", capitulo: "18.4.3 + cap. 10 y 25" },
  { id: "especial", nombre: "Marco especial", capitulo: "18.7 + cap. 10 y 25" },
];

export interface DatosColumna {
  // sección y materiales
  b?: number; // lado menor o ancho (cm)
  h?: number; // otro lado (cm)
  lu?: number; // altura libre (cm)
  fc?: number; // kg/cm²
  fy?: number; // longitudinal, kg/cm²
  fyt?: number; // transversal, kg/cm²
  recubrimiento?: number; // libre, hasta el estribo (cm)
  Pu?: number; // carga axial mayorada (t), solo para marco especial
  // longitudinal
  nBarras?: number;
  varilla?: number; // No.
  sepLibre?: number; // separación libre mínima entre varillas longitudinales (cm)
  distSinSoporte?: number; // máx. distancia libre de una varilla sin soporte lateral a una soportada (cm)
  traslapeCentral?: boolean; // traslapes solo en la mitad central de la altura
  // transversal
  estribo?: number; // No.
  gancho?: 90 | 135; // ángulo del gancho (°)
  extGancho?: number; // extensión del gancho (cm)
  s?: number; // separación de estribos (ordinario) o fuera de lo (intermedio/especial), cm
  lo?: number; // longitud de la zona confinada en cada extremo (cm)
  so?: number; // separación de estribos dentro de lo (cm)
  primerEstribo?: number; // distancia de la cara del nudo/losa al primer estribo (cm)
  hx?: number; // máx. separación centro a centro de varillas con soporte lateral (cm)
  ramasB?: number; // ramas paralelas al lado b (confinan a lo largo de h)
  ramasH?: number; // ramas paralelas al lado h (confinan a lo largo de b)
}

export type EstadoRevision = "cumple" | "no-cumple" | "pendiente";

export interface Requisito {
  id: string;
  grupo: "Sección y materiales" | "Refuerzo longitudinal" | "Refuerzo transversal";
  texto: string; // qué se revisa
  articulo: string; // referencia ACI 318-19
  estado: EstadoRevision;
  detalle?: string; // valor medido contra el límite
}

const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString("es-GT");
const n4 = (x: number) => x.toFixed(4);
const hay = (...v: (number | undefined)[]) => v.every((x) => x !== undefined && Number.isFinite(x) && x > 0);

/** Separación máxima de estribos según 25.7.2.1: 16 db, 48 dbt y la menor dimensión. */
export function sMax25721(db: number, dbt: number, dimMin: number) {
  return Math.min(16 * db, 48 * dbt, dimMin);
}

/** so según 18.7.5.3(c): 10 + (35 − hx)/3 cm, entre 10 y 15 cm. */
export function soHx(hx: number) {
  return Math.min(15, Math.max(10, 10 + (35 - hx) / 3));
}

/** Ash/(s·bc) mínimo de la Tabla 18.7.5.4 para estribos rectangulares. */
export function ashMinimo(d: { b: number; h: number; recubrimiento: number; fc: number; fyt: number; Pu?: number; nBarras?: number }) {
  const Ag = d.b * d.h;
  const Ach = (d.b - 2 * d.recubrimiento) * (d.h - 2 * d.recubrimiento);
  const a = 0.3 * (Ag / Ach - 1) * (d.fc / d.fyt);
  const bb = 0.09 * (d.fc / d.fyt);
  const cargaAlta = (d.Pu ?? 0) * 1000 > 0.3 * Ag * d.fc || d.fc > 700;
  let c = 0;
  if (cargaAlta && d.Pu && d.nBarras && d.nBarras > 2) {
    const kf = Math.max(1, d.fc / 1785 + 0.6); // f'c / 175 MPa + 0.6 ≥ 1
    const kn = d.nBarras / (d.nBarras - 2); // todas las varillas con soporte lateral (18.7.5.2(f))
    c = (0.2 * kf * kn * d.Pu * 1000) / (d.fyt * Ach);
  }
  return { a, b: bb, c, cargaAlta, requerido: Math.max(a, bb, c) };
}

export function revisarRefuerzo(marco: TipoMarco, d: DatosColumna): Requisito[] {
  const out: Requisito[] = [];
  const add = (r: Omit<Requisito, "estado"> & { ok?: boolean | null }) => {
    const { ok, ...resto } = r;
    out.push({ ...resto, estado: ok === undefined || ok === null ? "pendiente" : ok ? "cumple" : "no-cumple" });
  };

  const db = d.varilla ? DIAMETRO_VARILLA[d.varilla] : undefined;
  const dbt = d.estribo ? DIAMETRO_VARILLA[d.estribo] : undefined;
  const Abt = d.estribo ? AREA_VARILLA[d.estribo] : undefined;
  const Ab = d.varilla ? AREA_VARILLA[d.varilla] : undefined;
  const dimMin = hay(d.b, d.h) ? Math.min(d.b!, d.h!) : undefined;
  const dimMax = hay(d.b, d.h) ? Math.max(d.b!, d.h!) : undefined;
  const sismico = marco !== "ordinario";
  const grado80 = (d.fy ?? 0) > 4200; // varilla grado 80 (550 MPa): límites más estrictos

  // ---------- Sección y materiales ----------
  if (marco === "especial") {
    add({
      id: "dim-min", grupo: "Sección y materiales", articulo: "18.7.2.1(a)",
      texto: "Dimensión menor de la sección ≥ 30 cm",
      ok: dimMin === undefined ? null : dimMin >= 30,
      detalle: dimMin === undefined ? undefined : `${n1(dimMin)} cm`,
    });
    add({
      id: "relacion", grupo: "Sección y materiales", articulo: "18.7.2.1(b)",
      texto: "Relación lado menor / lado mayor ≥ 0.4",
      ok: dimMin === undefined ? null : dimMin / dimMax! >= 0.4 - 1e-9,
      detalle: dimMin === undefined ? undefined : `${(dimMin / dimMax!).toFixed(2)}`,
    });
  }
  const fcMin = marco === "especial" ? 210 : 175;
  add({
    id: "fc-min", grupo: "Sección y materiales", articulo: "Tabla 19.2.1.1",
    texto: `f'c ≥ ${fcMin} kg/cm²${marco === "especial" ? " (marcos especiales)" : ""}`,
    ok: hay(d.fc) ? d.fc! >= fcMin : null,
    detalle: hay(d.fc) ? `${n1(d.fc!)} kg/cm²` : undefined,
  });
  add({
    id: "recubrimiento", grupo: "Sección y materiales", articulo: "20.5.1.3.1",
    texto: "Recubrimiento libre al estribo ≥ 4 cm (no expuesto a la intemperie)",
    ok: hay(d.recubrimiento) ? d.recubrimiento! >= 4 - 1e-9 : null,
    detalle: hay(d.recubrimiento) ? `${n1(d.recubrimiento!)} cm` : undefined,
  });

  // ---------- Refuerzo longitudinal ----------
  const rhoMax = marco === "especial" ? 0.06 : 0.08;
  const rho = hay(d.b, d.h, d.nBarras) && Ab ? (d.nBarras! * Ab) / (d.b! * d.h!) : undefined;
  add({
    id: "cuantia", grupo: "Refuerzo longitudinal", articulo: marco === "especial" ? "18.7.4.1" : "10.6.1.1",
    texto: `Cuantía 1 % ≤ ρ ≤ ${rhoMax * 100} %`,
    ok: rho === undefined ? null : rho >= 0.01 - 1e-9 && rho <= rhoMax + 1e-9,
    detalle: rho === undefined ? undefined : `ρ = ${(rho * 100).toFixed(2)} % (${d.nBarras} No. ${d.varilla})`,
  });
  add({
    id: "n-barras", grupo: "Refuerzo longitudinal", articulo: "10.7.3.1",
    texto: "Al menos 4 varillas longitudinales (estribos rectangulares)",
    ok: hay(d.nBarras) ? d.nBarras! >= 4 : null,
    detalle: hay(d.nBarras) ? `${d.nBarras} varillas` : undefined,
  });
  const sepMin = db ? Math.max(1.5 * db, 4) : undefined;
  add({
    id: "sep-libre", grupo: "Refuerzo longitudinal", articulo: "25.2.3",
    texto: "Separación libre entre varillas ≥ máx(1.5 db, 4 cm, 4/3 del agregado)",
    ok: sepMin !== undefined && hay(d.sepLibre) ? d.sepLibre! >= sepMin - 1e-9 : null,
    detalle: sepMin !== undefined && hay(d.sepLibre) ? `${n1(d.sepLibre!)} cm (mín. ${n1(sepMin)} cm; revisar también el agregado)` : undefined,
  });
  if (marco === "especial") {
    add({
      id: "traslape", grupo: "Refuerzo longitudinal", articulo: "18.7.4.3",
      texto: "Traslapes solo en la mitad central de la altura, confinados como en lo",
      ok: d.traslapeCentral === undefined ? null : d.traslapeCentral,
      detalle: d.traslapeCentral === undefined ? undefined : d.traslapeCentral ? "En la mitad central" : "En los extremos o en el nudo",
    });
  }

  // ---------- Refuerzo transversal ----------
  if (db && dbt) {
    const minEstribo = d.varilla! >= 11 ? 4 : 3;
    add({
      id: "diam-estribo", grupo: "Refuerzo transversal", articulo: "25.7.2.2",
      texto: "Estribo No. 3 para longitudinales hasta No. 10; No. 4 para No. 11 o mayores",
      ok: d.estribo! >= minEstribo,
      detalle: `Estribo No. ${d.estribo}, longitudinal No. ${d.varilla} (mín. No. ${minEstribo})`,
    });
  } else {
    add({ id: "diam-estribo", grupo: "Refuerzo transversal", articulo: "25.7.2.2", texto: "Estribo No. 3 para longitudinales hasta No. 10; No. 4 para No. 11 o mayores", ok: null });
  }
  add({
    id: "sin-soporte", grupo: "Refuerzo transversal", articulo: "25.7.2.3",
    texto: "Esquinas y varillas alternas sostenidas por esquina de estribo; ninguna varilla sin soporte a más de 15 cm libres de una sostenida",
    ok: d.distSinSoporte === undefined || !Number.isFinite(d.distSinSoporte) ? null : d.distSinSoporte <= 15 + 1e-9,
    detalle: d.distSinSoporte === undefined || !Number.isFinite(d.distSinSoporte) ? undefined : `${n1(d.distSinSoporte)} cm`,
  });

  // gancho
  if (dbt && d.gancho && hay(d.extGancho)) {
    const extMin = d.gancho === 135 ? Math.max(6 * dbt, 7.5) : 6 * dbt;
    const anguloOk = sismico ? d.gancho === 135 : true;
    add({
      id: "gancho", grupo: "Refuerzo transversal",
      articulo: sismico ? (marco === "especial" ? "25.3.4 y 18.7.5.2" : "25.3.4 y 18.4.3.3") : "Tabla 25.3.2",
      texto: sismico ? "Gancho sísmico de 135° con extensión ≥ máx(6 dbt, 7.5 cm)" : "Gancho de 90° o 135° con extensión ≥ 6 dbt (135°: ≥ 7.5 cm)",
      ok: anguloOk && d.extGancho! >= extMin - 1e-9,
      detalle: `${d.gancho}°, extensión ${n1(d.extGancho!)} cm (mín. ${n1(extMin)} cm)${anguloOk ? "" : " · debe ser de 135°"}`,
    });
  } else {
    add({
      id: "gancho", grupo: "Refuerzo transversal",
      articulo: sismico ? (marco === "especial" ? "25.3.4 y 18.7.5.2" : "25.3.4 y 18.4.3.3") : "Tabla 25.3.2",
      texto: sismico ? "Gancho sísmico de 135° con extensión ≥ máx(6 dbt, 7.5 cm)" : "Gancho de 90° o 135° con extensión ≥ 6 dbt (135°: ≥ 7.5 cm)",
      ok: null,
    });
  }

  if (marco === "ordinario") {
    const lim = db && dbt && dimMin !== undefined ? sMax25721(db, dbt, dimMin) : undefined;
    add({
      id: "s", grupo: "Refuerzo transversal", articulo: "25.7.2.1",
      texto: "Separación de estribos s ≤ mín(16 db, 48 dbt, dimensión menor)",
      ok: lim !== undefined && hay(d.s) ? d.s! <= lim + 1e-9 : null,
      detalle: lim !== undefined && hay(d.s) ? `${n1(d.s!)} cm (máx. ${n1(lim)} cm)` : undefined,
    });
    return out;
  }

  // zona confinada lo
  const loMin = dimMax !== undefined && hay(d.lu) ? Math.max(dimMax, d.lu! / 6, 45) : undefined;
  add({
    id: "lo", grupo: "Refuerzo transversal", articulo: marco === "especial" ? "18.7.5.1" : "18.4.3.3",
    texto: "Zona confinada lo ≥ máx(lado mayor, lu/6, 45 cm) en cada extremo",
    ok: loMin !== undefined && hay(d.lo) ? d.lo! >= loMin - 1e-9 : null,
    detalle: loMin !== undefined && hay(d.lo) ? `${n1(d.lo!)} cm (mín. ${n1(loMin)} cm)` : undefined,
  });

  if (marco === "intermedio") {
    const soLim = db && dbt && dimMin !== undefined ? Math.min((grado80 ? 6 : 8) * db, 24 * dbt, dimMin / 2, 30) : undefined;
    add({
      id: "so", grupo: "Refuerzo transversal", articulo: "18.4.3.3",
      texto: `Separación en lo: so ≤ mín(${grado80 ? 6 : 8} db, 24 dbt, lado menor / 2, 30 cm)`,
      ok: soLim !== undefined && hay(d.so) ? d.so! <= soLim + 1e-9 : null,
      detalle: soLim !== undefined && hay(d.so) ? `${n1(d.so!)} cm (máx. ${n1(soLim)} cm)` : undefined,
    });
    add({
      id: "primer", grupo: "Refuerzo transversal", articulo: "18.4.3.3",
      texto: "Primer estribo a no más de so/2 de la cara del nudo",
      ok: hay(d.so, d.primerEstribo) ? d.primerEstribo! <= d.so! / 2 + 1e-9 : null,
      detalle: hay(d.so, d.primerEstribo) ? `${n1(d.primerEstribo!)} cm (máx. ${n1(d.so! / 2)} cm)` : undefined,
    });
    // fuera de lo: separación de refuerzo a cortante (d/2) y de estribos de columna (25.7.2.1)
    const dEf = db && dbt && dimMin !== undefined && hay(d.recubrimiento) ? dimMin - d.recubrimiento! - dbt - db / 2 : undefined;
    const sLim = db && dbt && dimMin !== undefined && dEf !== undefined ? Math.min(sMax25721(db, dbt, dimMin), dEf / 2) : undefined;
    add({
      id: "s-fuera", grupo: "Refuerzo transversal", articulo: "18.4.3.5, 10.7.6.5.2 y 25.7.2.1",
      texto: "Fuera de lo: s ≤ mín(d/2, 16 db, 48 dbt, dimensión menor)",
      ok: sLim !== undefined && hay(d.s) ? d.s! <= sLim + 1e-9 : null,
      detalle: sLim !== undefined && hay(d.s) ? `${n1(d.s!)} cm (máx. ${n1(sLim)} cm; d/2 con d ≈ ${n1(dEf!)} cm en el lado menor)` : undefined,
    });
    return out;
  }

  // ---------- especial ----------
  const Ag = hay(d.b, d.h) ? d.b! * d.h! : undefined;
  const cargaAlta = Ag !== undefined && hay(d.fc) ? (d.Pu ?? 0) * 1000 > 0.3 * Ag * d.fc! || d.fc! > 700 : undefined;
  const hxMax = cargaAlta ? 20 : 35;
  add({
    id: "hx", grupo: "Refuerzo transversal", articulo: cargaAlta ? "18.7.5.2(e) y (f)" : "18.7.5.2(e)",
    texto: cargaAlta
      ? "Pu > 0.3 Ag f'c: todas las varillas perimetrales con soporte lateral y hx ≤ 20 cm"
      : "Separación hx entre varillas con soporte lateral ≤ 35 cm",
    ok: hay(d.hx) && cargaAlta !== undefined ? d.hx! <= hxMax + 1e-9 : null,
    detalle: hay(d.hx) && cargaAlta !== undefined ? `hx = ${n1(d.hx!)} cm (máx. ${hxMax} cm)` : undefined,
  });
  const soLim = db && dimMin !== undefined && hay(d.hx) ? Math.min(dimMin / 4, (grado80 ? 5 : 6) * db, soHx(d.hx!)) : undefined;
  add({
    id: "so", grupo: "Refuerzo transversal", articulo: "18.7.5.3",
    texto: `Separación en lo: so ≤ mín(lado menor / 4, ${grado80 ? 5 : 6} db, 10 + (35 − hx)/3 cm entre 10 y 15 cm)`,
    ok: soLim !== undefined && hay(d.so) ? d.so! <= soLim + 1e-9 : null,
    detalle: soLim !== undefined && hay(d.so) ? `${n1(d.so!)} cm (máx. ${n1(soLim)} cm)` : undefined,
  });

  // confinamiento Ash en cada dirección
  const puedeAsh = hay(d.b, d.h, d.recubrimiento, d.fc, d.fyt, d.so) && Abt !== undefined;
  const req0 = puedeAsh ? ashMinimo({ b: d.b!, h: d.h!, recubrimiento: d.recubrimiento!, fc: d.fc!, fyt: d.fyt!, Pu: d.Pu, nBarras: d.nBarras }) : undefined;
  // con carga alta el término (c) necesita el número de varillas: sin él queda pendiente
  const req = req0 && !(req0.cargaAlta && !hay(d.nBarras)) ? req0 : undefined;
  const textoReq = req ? `mín. ${n4(req.requerido)} = máx(a ${n4(req.a)}, b ${n4(req.b)}${req.cargaAlta ? `, c ${n4(req.c)}` : ""})` : "";
  for (const [id, ramas, bc, lado] of [
    ["ash-b", d.ramasH, hay(d.b, d.recubrimiento) ? d.b! - 2 * d.recubrimiento! : undefined, "b"],
    ["ash-h", d.ramasB, hay(d.h, d.recubrimiento) ? d.h! - 2 * d.recubrimiento! : undefined, "h"],
  ] as const) {
    const ok = req && hay(ramas) && bc ? (ramas! * Abt!) / (d.so! * bc) >= req.requerido - 1e-9 : null;
    const prov = req && hay(ramas) && bc ? (ramas! * Abt!) / (d.so! * bc) : undefined;
    add({
      id, grupo: "Refuerzo transversal", articulo: "18.7.5.4 (Tabla 18.7.5.4)",
      texto: `Confinamiento a lo largo de ${lado}: Ash/(so·bc) ≥ requerido`,
      ok,
      detalle: prov !== undefined
        ? `${ramas} ramas No. ${d.estribo} → ${n4(prov)} (${textoReq}); con estas ramas so ≤ ${(Math.floor(((ramas! * Abt!) / (req!.requerido * bc!)) * 10) / 10).toLocaleString("es-GT")} cm`
        : undefined,
    });
  }
  const sFueraLim = db ? Math.min((grado80 ? 5 : 6) * db, 15) : undefined;
  add({
    id: "s-fuera", grupo: "Refuerzo transversal", articulo: "18.7.5.5",
    texto: `Fuera de lo: s ≤ mín(${grado80 ? 5 : 6} db, 15 cm)`,
    ok: sFueraLim !== undefined && hay(d.s) ? d.s! <= sFueraLim + 1e-9 : null,
    detalle: sFueraLim !== undefined && hay(d.s) ? `${n1(d.s!)} cm (máx. ${n1(sFueraLim)} cm)` : undefined,
  });
  return out;
}
