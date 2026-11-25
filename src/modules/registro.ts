import type { ArbolDecision, ModuloDia, NodoDecision } from "./tipos";
import SimuladorColumna from "./dia1/SimuladorColumna";
import RefuerzoColumna from "./dia1/RefuerzoColumna";
import SimuladorPlanta from "./dia2/SimuladorPlanta";
import ColumnaCorta from "./dia2/ColumnaCorta";
import SimuladorZapata from "./dia3/SimuladorZapata";
import SimuladorPilotes from "./dia3/SimuladorPilotes";
import SimuladorMarco from "./dia4/SimuladorMarco";
import SimuladorMuro from "./dia5/SimuladorMuro";

function arbol(inicio: string, nodos: NodoDecision[]): ArbolDecision {
  return { inicio, nodos: Object.fromEntries(nodos.map((n) => [n.id, n])) };
}

const dia1: ModuloDia = {
  n: 1,
  titulo: "El concreto no llegó a la resistencia",
  tema: "Evaluación de columnas",
  resumen: "Cilindros de 210 kg/cm² en columnas diseñadas con 280. ¿Aceptar, pedir núcleos o demoler?",
  software: "ETABS",
  fecha: "Lunes 7 de diciembre de 2026",
  estado: "listo",
  herramientas: [
    { id: "simulador", nombre: "Simulador P‑M", componente: SimuladorColumna },
    { id: "refuerzo", nombre: "Refuerzo de columnas", componente: RefuerzoColumna },
  ],
  asistenteEnPestana: false,
  pendientes: [],
  arbol: arbol("inicio", [
    { id: "inicio", tipo: "accion", texto: "Los cilindros salieron por debajo de f'c.", siguiente: "p1" },
    { id: "p1", tipo: "pregunta", texto: "¿Cumple el criterio de aceptación de cilindros de ACI 318-19?", ayuda: "Promedio de 3 ensayos consecutivos ≥ f'c y ninguno menor que f'c − 35 kg/cm² (26.12.3.1).", si: "ok1", no: "a1" },
    { id: "ok1", tipo: "resultado", texto: "Aceptar y documentar en bitácora.", gravedad: "ok" },
    { id: "a1", tipo: "accion", texto: "Extraer núcleos (mínimo 3 por zona dudosa) con laboratorio acreditado.", siguiente: "p2" },
    { id: "p2", tipo: "pregunta", texto: "¿Los núcleos cumplen?", ayuda: "Promedio ≥ 0.85 f'c y ningún núcleo menor que 0.75 f'c (26.12.6.1).", si: "ok2", no: "a2" },
    { id: "ok2", tipo: "resultado", texto: "Aceptar: el concreto en sitio es adecuado. Documentar resultados de núcleos.", gravedad: "ok" },
    { id: "a2", tipo: "accion", texto: "Pedir revisión del proyectista con el f'c real.", siguiente: "p3" },
    { id: "p3", tipo: "pregunta", texto: "¿La demanda (Pu, Mu) de cada columna cae dentro de la curva con el f'c real?", herramienta: "simulador", si: "ok3", no: "fin" },
    { id: "ok3", tipo: "resultado", texto: "Aceptar con dictamen escrito del proyectista y documentar.", gravedad: "alerta" },
    { id: "fin", tipo: "resultado", texto: "Reforzar (encamisado), cambiar el uso o demoler: lo decide el proyectista por escrito.", gravedad: "alto" },
  ]),
  checklist: [
    { id: "trazabilidad", titulo: "Trazabilidad", descripcion: "Qué columnas se colaron con el lote o camión que dio bajo." },
    { id: "despacho", titulo: "Despacho", descripcion: "Boletas de la planta, horas de salida y llegada, agua agregada en obra." },
    { id: "muestras", titulo: "Muestras", descripcion: "Cómo se moldearon, curaron y transportaron los cilindros." },
    { id: "nucleos", titulo: "Núcleos", descripcion: "Ubicación, cantidad y laboratorio que realiza los ensayos." },
    { id: "dictamen", titulo: "Dictamen", descripcion: "Revisión del proyectista por escrito, con el f'c real." },
    { id: "bitacora", titulo: "Bitácora", descripcion: "Fechas, resultados, decisiones y responsables de cada paso." },
  ],
  conclusion: "No toda baja resistencia implica demolición, pero toda baja resistencia exige verificación analítica.",
};

const dia2: ModuloDia = {
  n: 2,
  titulo: "Cambiaron la arquitectura sin avisar",
  tema: "Torsión e irregularidades",
  resumen: "Un muro de mampostería en una esquina y un hueco de escalera que nadie consultó.",
  software: "Midas Gen",
  fecha: "Martes 8 de diciembre de 2026",
  estado: "listo",
  herramientas: [
    { id: "planta", nombre: "Planta y torsión", componente: SimuladorPlanta },
    { id: "columna-corta", nombre: "Columna corta", componente: ColumnaCorta },
  ],
  pendientes: [],
  arbol: arbol("inicio", [
    { id: "inicio", tipo: "accion", texto: "Se detectó un cambio arquitectónico en obra.", siguiente: "p1" },
    { id: "p1", tipo: "pregunta", texto: "¿El cambio toca muros, huecos de losa o alturas libres de columnas?", ayuda: "Un antepecho pegado a una columna también cuenta: forma una columna corta.", herramienta: "columna-corta", si: "p2", no: "ok1" },
    { id: "ok1", tipo: "resultado", texto: "Registrar en bitácora y continuar.", gravedad: "ok" },
    { id: "p2", tipo: "pregunta", texto: "¿Lo autorizó el calculista por escrito?", si: "ok2", no: "a1" },
    { id: "ok2", tipo: "resultado", texto: "Verificar que se construya según lo aprobado.", gravedad: "ok" },
    { id: "a1", tipo: "accion", texto: "Detener esa actividad y notificar al calculista.", siguiente: "a2" },
    { id: "a2", tipo: "accion", texto: "El calculista revisa el cambio en el modelo.", siguiente: "p3" },
    { id: "p3", tipo: "pregunta", texto: "¿Cumplen la torsión (Δmáx/Δprom ≤ 1.2) y las derivas?", ayuda: "La planta interactiva muestra cómo cambia la torsión con el muro o el hueco; la revisión formal la hace el calculista en su modelo.", herramienta: "planta", si: "ok3", no: "fin" },
    { id: "ok3", tipo: "resultado", texto: "Aceptar con planos actualizados.", gravedad: "alerta" },
    { id: "fin", tipo: "resultado", texto: "Aislar el muro con junta, rebalancear la rigidez o retirar el muro.", gravedad: "alto" },
  ]),
  checklist: [
    { id: "vanos", titulo: "Vanos", descripcion: "Ventanas o puertas cerradas, o abiertas, distinto a los planos." },
    { id: "antepechos", titulo: "Antepechos", descripcion: "Muros bajos pegados a columnas, sin junta (columna corta)." },
    { id: "losas", titulo: "Losas", descripcion: "Huecos nuevos o ampliados, varillas de losa cortadas." },
    { id: "muros", titulo: "Muros", descripcion: "Concentrados en un solo lado o en una esquina del edificio." },
    { id: "primer-nivel", titulo: "Primer nivel", descripcion: "Mucho más abierto que los niveles de arriba (piso blando)." },
    { id: "juntas", titulo: "Juntas", descripcion: "Muros sin holgura ni anclaje cuando los planos los indican aislados." },
  ],
  conclusion: "Un elemento que «no carga nada» puede cambiar cómo se mueve todo el edificio.",
};

const dia3: ModuloDia = {
  n: 3,
  titulo: "Lo que no se ve, también se inspecciona",
  tema: "Cimentación superficial y pilotes",
  resumen: "Una zapata sobre relleno y un suelo de pilotes distinto al del estudio geotécnico.",
  software: "Midas Gen",
  fecha: "Miércoles 9 de diciembre de 2026",
  estado: "listo",
  herramientas: [
    { id: "zapata", nombre: "Zapata", componente: SimuladorZapata },
    { id: "pilotes", nombre: "Pilotes", componente: SimuladorPilotes },
  ],
  pendientes: [],
  arbol: arbol("inicio", [
    { id: "inicio", tipo: "accion", texto: "Excavar o perforar.", siguiente: "p1" },
    { id: "p1", tipo: "pregunta", texto: "¿El nivel y el suelo coinciden con el estudio geotécnico?", ayuda: "En el simulador de zapata compara el suelo firme del estudio con un relleno.", herramienta: "zapata", si: "ok1", no: "a1" },
    { id: "ok1", tipo: "resultado", texto: "Liberar el vaciado y registrar.", gravedad: "ok" },
    { id: "a1", tipo: "accion", texto: "Detener esa actividad y notificar al geotecnista y al calculista.", siguiente: "a2" },
    { id: "a2", tipo: "accion", texto: "Sondeos complementarios o prueba de carga.", siguiente: "a3" },
    { id: "a3", tipo: "accion", texto: "Recalcular la cimentación con el suelo real.", siguiente: "p2" },
    { id: "p2", tipo: "pregunta", texto: "¿Cumple el diseño original con el suelo real?", ayuda: "El simulador de pilotes compara el perfil del estudio con el encontrado en obra (y el de zapata, el suelo firme con el relleno). La revisión formal es del geotecnista y el calculista.", herramienta: "pilotes", si: "ok2", no: "fin" },
    { id: "ok2", tipo: "resultado", texto: "Continuar y documentar.", gravedad: "alerta" },
    { id: "fin", tipo: "resultado", texto: "Alargar pilotes, agregar pilotes o rediseñar el cabezal o la zapata.", gravedad: "alto" },
  ]),
  checklist: [
    { id: "desplante", titulo: "Nivel de desplante", descripcion: "Verificado con topografía contra los planos." },
    { id: "fondo", titulo: "Fondo", descripcion: "Limpio, sin agua ni lodo, con solado de concreto pobre." },
    { id: "suelo", titulo: "Suelo", descripcion: "Coincide con el estudio; si no, actividad detenida y notificada." },
    { id: "zapata", titulo: "Zapata o cabezal", descripcion: "Dimensiones, peralte, acero y recubrimiento de 7.5 cm." },
    { id: "pilotes", titulo: "Pilotes", descripcion: "Registro de cada uno: longitud, estratos, agua y concreto colocado." },
    { id: "ejes", titulo: "Ejes", descripcion: "Columnas centradas y varillas de arranque en su posición." },
  ],
  conclusion: "La cimentación no se puede revisar después: se valida en campo antes del vaciado.",
};

const dia4: ModuloDia = {
  n: 4,
  titulo: "El mito de «más acero es mejor»",
  tema: "Marcos: columna fuerte – viga débil",
  resumen: "Varillas No. 6 en lugar de No. 5 en las vigas: «le estoy regalando acero».",
  software: "ETABS (pushover)",
  fecha: "Jueves 10 de diciembre de 2026",
  estado: "listo",
  herramientas: [{ id: "marco", nombre: "Columna fuerte – viga débil", componente: SimuladorMarco }],
  pendientes: [],
  arbol: arbol("inicio", [
    { id: "inicio", tipo: "accion", texto: "Revisar el armado de vigas antes de colar.", siguiente: "p1" },
    { id: "p1", tipo: "pregunta", texto: "¿Coincide con los planos (número, diámetro y posición)?", si: "ok1", no: "a1" },
    { id: "ok1", tipo: "resultado", texto: "Liberar el colado.", gravedad: "ok" },
    { id: "a1", tipo: "accion", texto: "Detener el colado y notificar al calculista.", siguiente: "p2" },
    { id: "p2", tipo: "pregunta", texto: "¿Ya se coló?", si: "a2", no: "ok2" },
    { id: "ok2", tipo: "resultado", texto: "Corregir el armado antes de colar.", gravedad: "ok" },
    { id: "a2", tipo: "accion", texto: "Revisión del calculista con el acero real.", siguiente: "p3" },
    { id: "p3", tipo: "pregunta", texto: "¿Cumple columna fuerte – viga débil (≥ 1.2) y el corte?", ayuda: "El simulador compara el armado de planos con el colocado: relación columna/viga, corte, fuerza en el nudo y mecanismo de colapso.", herramienta: "marco", si: "ok3", no: "fin" },
    { id: "ok3", tipo: "resultado", texto: "Aceptar con planos actualizados.", gravedad: "alerta" },
    { id: "fin", tipo: "resultado", texto: "Encamisar columnas o reconstruir la viga.", gravedad: "alto" },
  ]),
  checklist: [
    { id: "longitudinal", titulo: "Acero longitudinal", descripcion: "Número y diámetro arriba y abajo, igual a los planos." },
    { id: "estribos", titulo: "Estribos", descripcion: "Cerrados, con ganchos a 135° y a corta separación junto a las columnas." },
    { id: "traslapes", titulo: "Traslapes", descripcion: "Fuera de los nudos y de las zonas de rótula de las vigas." },
    { id: "losa", titulo: "Losa", descripcion: "Sin bastones ni varillas adicionales no indicadas sobre las vigas." },
    { id: "nudo", titulo: "Nudo", descripcion: "Varillas de columna continuas y estribos dentro del nudo." },
    { id: "colocacion", titulo: "Colocación", descripcion: "Separación y recubrimiento que permitan colar y vibrar." },
  ],
  conclusion: "En sismo no gana el elemento más fuerte, sino el que falla en el lugar correcto.",
};

const dia5: ModuloDia = {
  n: 5,
  titulo: "Cuando el muro se aplasta",
  tema: "Muros de ductilidad limitada",
  resumen: "Bordes congestionados, estribos quitados y cangrejeras en las esquinas inferiores.",
  software: "ETABS / Midas Gen",
  fecha: "Viernes 11 de diciembre de 2026",
  estado: "listo",
  herramientas: [{ id: "muro", nombre: "Compresión en el borde", componente: SimuladorMuro }],
  pendientes: [],
  arbol: arbol("inicio", [
    { id: "inicio", tipo: "accion", texto: "Revisar el armado del borde del muro antes de colar.", siguiente: "p1" },
    { id: "p1", tipo: "pregunta", texto: "¿Coincide con los planos y hay espacio para colar y vibrar?", ayuda: "El simulador muestra por qué el borde importa: compresión contra 0.2 f'c y espesor mínimo (altura libre ÷ 16).", herramienta: "muro", si: "a1", no: "fin1" },
    { id: "fin1", tipo: "resultado", texto: "Detener y pedir solución al calculista (extremo ensanchado, otro espesor u otro armado).", gravedad: "alto" },
    { id: "a1", tipo: "accion", texto: "Colar con vibrado adecuado.", siguiente: "a2" },
    { id: "a2", tipo: "accion", texto: "Desencofrar e inspeccionar esquinas y extremos.", siguiente: "p2" },
    { id: "p2", tipo: "pregunta", texto: "¿Hay cangrejeras en el borde?", ayuda: "En el simulador puedes poner el largo de la cangrejera y ver cuánto sube la compresión.", herramienta: "muro", si: "a3", no: "ok1" },
    { id: "ok1", tipo: "resultado", texto: "Aceptar y registrar.", gravedad: "ok" },
    { id: "a3", tipo: "accion", texto: "Medir, fotografiar, documentar y avisar al calculista.", siguiente: "fin2" },
    { id: "fin2", tipo: "resultado", texto: "Reparar con procedimiento aprobado; si es profunda o en el borde, evaluación del calculista.", gravedad: "alerta" },
  ]),
  checklist: [
    { id: "espesor", titulo: "Espesor y malla", descripcion: "Espesor del muro y malla simple o doble según planos." },
    { id: "borde", titulo: "Elementos de borde", descripcion: "Varillas y estribos de los extremos como en planos, sin quitar nada." },
    { id: "espacio", titulo: "Espacio para colar", descripcion: "Separación que permita pasar el concreto y el vibrador." },
    { id: "concreto", titulo: "Concreto", descripcion: "Mezcla especificada, sin agua agregada en obra, y vibrado." },
    { id: "formaleta", titulo: "Formaleta", descripcion: "Hermética, sin fugas de lechada en esquinas y base." },
    { id: "desencofrado", titulo: "Desencofrado", descripcion: "Revisar esquinas y extremos; registrar cada defecto." },
  ],
  conclusion: "El extremo del muro es su columna: si se aplasta, el muro falla.",
};

export const DIAS: ModuloDia[] = [dia1, dia2, dia3, dia4, dia5];
export const obtenerDia = (n: number) => DIAS.find((d) => d.n === n);
