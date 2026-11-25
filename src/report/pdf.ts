import { jsPDF } from "jspdf";
import type { Inspeccion } from "../store/inspecciones";
import type { ModuloDia } from "../modules/tipos";
import { recorridoTexto } from "../components/Asistente";

/** Las fuentes estándar del PDF no traen algunos símbolos: se cambian por equivalentes. */
const limpiar = (t: string) =>
  t.replace(/→/g, "->").replace(/▸/g, "-").replace(/■/g, "=>").replace(/¿\?/g, "?").replace(/≥/g, ">=").replace(/≤/g, "<=").replace(/Δ/g, "Delta ").replace(/[‑]/g, "-");

const ESTADO: Record<string, string> = { cumple: "Cumple", "no-cumple": "No cumple", na: "N/A", "": "Sin revisar" };

/** Genera el reporte de la visita para la bitácora, en PDF tamaño carta. */
export function generarReporte(insp: Inspeccion, dia: ModuloDia) {
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const W = 215.9, M = 18, ancho = W - 2 * M;
  let y = M;

  const salto = (alto: number) => {
    if (y + alto > 260) {
      doc.addPage();
      y = M;
    }
  };
  const parrafo = (texto: string, tam = 10, estilo: "normal" | "bold" | "italic" = "normal", color = 30) => {
    doc.setFont("helvetica", estilo).setFontSize(tam).setTextColor(color);
    const lineas = doc.splitTextToSize(limpiar(texto), ancho) as string[];
    for (const l of lineas) {
      salto(tam * 0.45);
      doc.text(l, M, y);
      y += tam * 0.45;
    }
    y += 1.5;
  };
  const titulo = (t: string) => {
    salto(12);
    y += 3;
    doc.setDrawColor(232, 115, 12).setLineWidth(0.6).line(M, y + 1.5, M + 12, y + 1.5);
    y += 6;
    parrafo(t, 12, "bold", 40);
  };

  doc.setFillColor(46, 58, 70).rect(0, 0, W, 30, "F");
  doc.setTextColor(255).setFont("helvetica", "bold").setFontSize(15).text("Reporte de inspección estructural", M, 13);
  doc.setFont("helvetica", "normal").setFontSize(10).text(`Día ${dia.n}: ${dia.titulo} · ${dia.tema}`, M, 21);
  y = 40;

  const fecha = new Date(insp.actualizada).toLocaleString("es-GT");
  parrafo(`Obra: ${insp.obra || "—"}`, 10, "bold");
  parrafo(`Ubicación: ${insp.ubicacion || "—"}    Elemento: ${insp.elemento || "—"}`);
  parrafo(`Inspector: ${insp.inspector || "—"}    Fecha: ${fecha}`);

  titulo("Recorrido del árbol de decisión");
  const rec = recorridoTexto(dia.arbol, insp.recorrido);
  if (rec.length) rec.forEach((l) => parrafo(l));
  else parrafo("No se usó el asistente de decisión en esta visita.", 10, "italic", 90);

  titulo("Lista de verificación");
  for (const it of dia.checklist) {
    const r = insp.checklist[it.id];
    parrafo(`${it.titulo}: ${ESTADO[r?.estado ?? ""]}`, 10, "bold");
    parrafo(it.descripcion, 9, "italic", 90);
    if (r?.observacion) parrafo(`Observaciones: ${r.observacion}`);
    if (r?.fotos?.length) {
      let x = M;
      const fw = 55, fh = 41;
      salto(fh + 4);
      for (const f of r.fotos) {
        if (x + fw > W - M) {
          x = M;
          y += fh + 3;
          salto(fh + 4);
        }
        try {
          doc.addImage(f, "JPEG", x, y, fw, fh);
        } catch {
          /* foto ilegible: se omite */
        }
        x += fw + 3;
      }
      y += fh + 4;
    }
  }

  if (insp.notas) {
    titulo("Notas");
    parrafo(insp.notas);
  }

  titulo("Aviso");
  parrafo(
    "Este reporte documenta la inspección de campo. Los cálculos de la aplicación son de apoyo: los marcados como «didácticos» son modelos simplificados y ninguno sustituye el dictamen del calculista responsable.",
    9,
    "italic",
    90,
  );

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
    doc.text(`Supervisión Estructural Avanzada · FHA Guatemala · página ${i} de ${n}`, M, 272);
  }
  const nombre = `inspeccion-dia${dia.n}-${(insp.obra || "obra").replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}.pdf`;
  doc.save(nombre);
}
