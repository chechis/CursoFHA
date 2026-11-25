import { del, entries, get, set } from "idb-keyval";
import type { PasoRecorrido } from "../components/Asistente";
import type { RespuestaItem } from "../components/Checklist";

/** Una visita de inspección guardada en el propio dispositivo (IndexedDB), sin servidor. */
export interface Inspeccion {
  id: string;
  dia: number;
  creada: string; // ISO
  actualizada: string;
  obra: string;
  ubicacion: string;
  elemento: string;
  inspector: string;
  checklist: Record<string, RespuestaItem>;
  recorrido: PasoRecorrido[];
  notas: string;
}

const PREFIJO = "inspeccion:";

export function nuevaInspeccion(dia: number): Inspeccion {
  const ahora = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    dia,
    creada: ahora,
    actualizada: ahora,
    obra: "",
    ubicacion: "",
    elemento: "",
    inspector: localStorage.getItem("inspector") ?? "",
    checklist: {},
    recorrido: [],
    notas: "",
  };
}

export async function guardar(i: Inspeccion) {
  const reg = { ...i, actualizada: new Date().toISOString() };
  if (reg.inspector) localStorage.setItem("inspector", reg.inspector);
  await set(PREFIJO + i.id, reg);
  return reg;
}

export const obtener = (id: string) => get<Inspeccion>(PREFIJO + id);
export const borrar = (id: string) => del(PREFIJO + id);

export async function listar(): Promise<Inspeccion[]> {
  const todo = await entries<string, Inspeccion>();
  return todo
    .filter(([k]) => String(k).startsWith(PREFIJO))
    .map(([, v]) => v)
    .sort((a, b) => b.actualizada.localeCompare(a.actualizada));
}
