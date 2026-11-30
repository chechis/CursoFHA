---
name: run-app
description: Levantar y revisar la app Supervisor Estructural (Vite + React) en este equipo Windows. Úsala cuando pidan correr, abrir, probar o tomar capturas de la aplicación.
---

# Correr la app Supervisor Estructural

Pasos verificados en Windows 11 con PowerShell 5.1 (noviembre de 2026).

## 1. ¿Ya está corriendo?

Antes de arrancar nada, revisa el puerto 5173:

```powershell
$c = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($c) { (Get-CimInstance Win32_Process -Filter "ProcessId=$($c.OwningProcess)").CommandLine }
```

Si la línea de comando es `...\CursoFHA\node_modules\...\vite.js`, el servidor ya está arriba: usa http://localhost:5173/CursoFHA/ y no arranques otro.
Un aviso de tarea en segundo plano «stopped» o «didn't finish» **no** significa que el servidor se haya caído: compruébalo con este paso.

## 2. Node.js

La terminal de VS Code puede no tener Node en el PATH aunque esté instalado. Agrégalo solo para esa sesión:

```powershell
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$env:ProgramFiles\nodejs;" + $env:Path }
```

Si `C:\Program Files\nodejs\node.exe` no existe, **pide permiso al usuario** antes de instalar. winget no está en el PATH; se llama con la ruta completa:

```powershell
& "$env:LOCALAPPDATA\Microsoft\WindowsApps\winget.exe" install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements --disable-interactivity
```

El instalador abre una ventana de Windows para pedir permisos de administrador.

## 3. Dependencias

Solo si no existe `node_modules/`:

```powershell
npm install
```

El aviso de `core-js` sobre `allowScripts` es normal y no impide nada.

## 4. Servidor de desarrollo

Arráncalo en segundo plano (`run_in_background`), con el paso 2 en el mismo comando:

```powershell
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { $env:Path = "$env:ProgramFiles\nodejs;" + $env:Path }; npm run dev -- --port 5173 --strictPort
```

Espera a que responda:

```powershell
$ok = $false; for ($i = 0; $i -lt 20 -and -not $ok; $i++) { try { $ok = (Invoke-WebRequest -UseBasicParsing http://localhost:5173/CursoFHA/ -TimeoutSec 2).StatusCode -eq 200 } catch { Start-Sleep -Milliseconds 500 } }; $ok
```

El título se ve como `Supervisor Estructural Â· FHA` en `Invoke-WebRequest`. Es un problema de codificación de PowerShell, no de la app.

## 5. Revisar la app (no basta con que arranque)

Toma capturas con Edge sin ventana y **míralas** con Read. Una imagen en blanco significa que la app no cargó.

```powershell
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$out = "<directorio scratchpad>"
& $edge --headless=new --disable-gpu --no-first-run --user-data-dir="$out\edge-prof" --hide-scrollbars --window-size=1280,1600 --virtual-time-budget=5000 --screenshot="$out\dia1.png" "http://localhost:5173/CursoFHA/#/dia/1" | Out-Null
```

Edge imprime un error de `fallback_task_provider`. Ignóralo: la captura se guarda bien.

Las rutas usan hash. Cada pestaña se abre con `?h=<id>`:

| Ruta | Pestañas (`h`) |
|---|---|
| `#/` | Inicio |
| `#/dia/1` | `simulador`, `refuerzo`, `checklist` (sin pestaña de asistente) |
| `#/dia/2` | `planta`, `columna-corta`, `asistente`, `checklist` |
| `#/dia/3` | `zapata`, `pilotes`, `asistente`, `checklist` |
| `#/dia/4` | `marco`, `asistente`, `checklist` |
| `#/dia/5` | `muro`, `asistente`, `checklist` |
| `#/inspecciones`, `#/acerca` | Listas y página de información |

`#/dia/1?h=refuerzo` también acepta datos por la URL (`lu`, `b`, `h`, `fc`, `nBarras`, `varilla`, `marco`).

Valores esperados con el caso del curso, útiles para confirmar que el cálculo no cambió:
- **Día 1, P‑M:** φPn,máx baja de 245 t a 196 t. La columna «A · interior» cumple con 280 y no cumple con 210.
- **Día 4:** la relación ΣMnc/ΣMnb es 1.32 según planos y 0.94 con lo colocado en obra. El mecanismo pasa a «piso blando».

## 6. Pruebas del motor

```powershell
npm test
```

Deben pasar las 81 pruebas, en 6 archivos. Vitest usa `pool: "vmThreads"` (ver `vite.config.ts`) por un problema de rutas en Windows: no lo cambies.

## Otros detalles de este equipo

- `git` no está en el PATH de la terminal. GitHub Desktop sí está instalado.
- El modo Clase/Campo se guarda en `localStorage` (`modo`). Por defecto, y en Edge sin ventana, la app abre en modo Campo.
- Para detener el servidor, termina el proceso `node` que escucha en el puerto 5173 (paso 1).
