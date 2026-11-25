import type { ComponentType } from "react";

/** Nodo de un árbol de decisión del inspector. */
export interface NodoDecision {
  id: string;
  tipo: "pregunta" | "accion" | "resultado";
  texto: string;
  ayuda?: string;
  /** Herramienta del mismo día que ayuda a contestar (id de la pestaña). */
  herramienta?: string;
  si?: string; // pregunta: siguiente si la respuesta es Sí
  no?: string; // pregunta: siguiente si la respuesta es No
  siguiente?: string; // acción: siguiente paso
  gravedad?: "ok" | "alerta" | "alto"; // resultado
}

export interface ArbolDecision {
  inicio: string;
  nodos: Record<string, NodoDecision>;
}

export interface ItemChecklist {
  id: string;
  titulo: string;
  descripcion: string;
}

export interface Herramienta {
  id: string;
  nombre: string;
  componente: ComponentType;
}

export interface ModuloDia {
  n: number;
  titulo: string; // nombre del caso
  tema: string; // tema técnico
  resumen: string;
  software: string;
  fecha: string;
  estado: "listo" | "parcial";
  herramientas: Herramienta[];
  /** false: no mostrar el asistente como pestaña en la página del día (sigue en las inspecciones). */
  asistenteEnPestana?: boolean;
  /** Simuladores planeados que aún no están construidos. */
  pendientes: string[];
  arbol: ArbolDecision;
  checklist: ItemChecklist[];
  conclusion: string;
}
