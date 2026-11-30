# Supervisor Estructural · ¿Qué pasaría si…?

App web instalable (PWA) del curso **Supervisión Estructural Avanzada** para inspectores de campo del FHA Guatemala.
Funciona en computadora y celular, también sin internet, y guarda las inspecciones solo en el dispositivo.

## Qué trae

| Día | Tema | Simulador | Asistente de decisión | Lista de verificación |
|---|---|---|---|---|
| 1 | El concreto no llegó a la resistencia | ✅ Diagrama P‑M (f'c de diseño contra f'c real) y revisión del refuerzo de columnas según el tipo de marco | ✅ ¹ | ✅ |
| 2 | Cambiaron la arquitectura sin avisar | ✅ Planta interactiva (CM, CR, Δmáx/Δprom, modos) y columna corta | ✅ | ✅ |
| 3 | Lo que no se ve, también se inspecciona | ✅ Zapata (presión, tercio central, descentramiento, asentamiento) y pilotes (perfil del estudio contra el real) | ✅ | ✅ |
| 4 | El mito de «más acero es mejor» | ✅ Columna fuerte – viga débil (planos contra obra), corte, fuerza en el nudo y mecanismo de colapso | ✅ | ✅ |
| 5 | Cuando el muro se aplasta | ✅ Compresión en el borde contra 0.2 f'c, efecto de la cangrejera y espesor mínimo del borde | ✅ | ✅ |

¹ En el Día 1 el asistente de decisión no aparece como pestaña en la página del día; se usa dentro de cada inspección (`asistenteEnPestana: false` en `registro.ts`).

Los simuladores se conectan entre sí: la columna corta (Día 2), el marco (Día 4) y el muro (Día 5) tienen un botón que abre la revisión del refuerzo de columnas del Día 1 con sus datos ya cargados (por ejemplo `#/dia/1?h=refuerzo&lu=230`).

- **Casos del curso:** cada simulador trae un botón para cargar el caso de clase (por ejemplo 280 → 210 kg/cm²).
- **Inspecciones:** datos de la visita, asistente, checklist con fotos y reporte PDF para bitácora.
- Cada resultado lleva su etiqueta: **Verificación normativa** (ACI 318-19, con pruebas automáticas) o **Didáctico** (modelo simplificado).

## Cómo correrla en VS Code

Requisitos: [Node.js](https://nodejs.org) 20 o más reciente.

```bash
npm install        # una sola vez
npm run dev        # abre http://localhost:5173/CursoFHA/ y se recarga al guardar
npm test           # pruebas del motor de cálculo
npm run build      # versión final en dist/ (con service worker para uso sin internet)
npm run preview    # prueba local de la versión final
```

Para probarla en el celular en la misma red: `npm run dev -- --host` y abre la dirección que aparece.
## Publicación

La app se publica sola en **https://chechis.github.io/CursoFHA/** con cada push a `main` (`.github/workflows/deploy.yml`: pruebas, compilación y GitHub Pages).
Si cambia el nombre del repositorio, hay que cambiar `base` en `vite.config.ts`.

## Estructura

```
src/
  engine/           motor de cálculo, funciones puras y pruebas (Vitest)
    columna.ts        diagrama de interacción P‑M con φ (ACI 318-19, cap. 22 y Tabla 21.2.2)
    aceptacion.ts     criterios de cilindros (26.12.3.1) y núcleos (26.12.6.1); con pruebas, aún sin pantalla propia
    cuantia.ts        límites de cuantía (10.6.1.1 y 18.7.4.1)
    refuerzoColumna.ts  refuerzo longitudinal y transversal de columnas por tipo de marco: separación de estribos,
                      lo, so (18.7.5.3), Ash mínimo (Tabla 18.7.5.4), ganchos y traslapes; lo no medido queda «pendiente»
    cimentacion.ts    zapata rígida (presión y asentamiento) y capacidad de pilotes por fuste y punta (didáctico)
    marcos.ts         columna fuerte – viga débil, corte por capacidad y mecanismos de colapso
    muros.ts          muros: esfuerzo contra 0.2 f'c, cangrejera y espesor mínimo del borde
    planta.ts         planta de un nivel con diafragma rígido: CM, CR, modos, torsión y columna corta (didáctico)
    *.test.ts         pruebas contra los valores del curso
  modules/
    registro.ts       los 5 días: árboles de decisión, checklists y herramientas
    dia1/             simulador P‑M y revisión del refuerzo de columnas (recibe datos de otros días por la URL)
    dia2/             planta interactiva y columna corta
    dia3/             zapata y pilotes
    dia4/             columna fuerte – viga débil y mecanismo de colapso
    dia5/             compresión en el borde del muro
  components/       gráfica SVG, asistente, checklist con fotos, etiquetas
  pages/            inicio, día, inspecciones, inspección, acerca
  store/            inspecciones guardadas en IndexedDB (idb-keyval)
  report/pdf.ts     reporte PDF de la visita (jsPDF)
```

## Cómo agregar el simulador de otro día

1. Escribe el cálculo en `src/engine/` como función pura y agrega sus pruebas.
2. Crea el componente en `src/modules/diaN/`.
3. Agrégalo en `herramientas` del día en `src/modules/registro.ts` y quítalo de `pendientes`.

## Aviso

La app ayuda al inspector a detectar, documentar y preguntar. No sustituye el dictamen del calculista responsable.
