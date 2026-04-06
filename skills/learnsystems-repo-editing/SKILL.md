---
name: learnsystems-repo-editing
description: >-
  Guía extensa para modificar LearnSystems (Vite + Express + CodeMirror): arquitectura,
  APIs, runners, POST /api/clean (Make/CMake), persistencia local (snapshotHash, clave exercise:),
  Sidebar.setActiveExample, writeVirtualFiles, buildCleanDetect, convenciones, puntos de extensión y archivos clave.
---

# Skill: LearnSystems Repo Editing

Guía para trabajar en el **código** de la aplicación LearnSystems. El proyecto está pensado como **herramienta personal de aprendizaje**: la arquitectura puede evolucionar; este skill describe el estado actual del repo y dónde tocar para cada tipo de cambio.

**Versión de referencia del proyecto:** **1.0** (`dockerRunner.js`: Dockerfile y Compose; pre-pull `LEARN_SYSTEMS_DOCKER_PULL_IMAGES` en `server.js`; `getComposeInvoke` en health).

## Propósito y alcance

- **Qué es LearnSystems**: editor local (navegador) + servidor Node que compila/ejecuta código y sirve material didáctico en Markdown.
- **Stack**: sin framework de UI en el cliente (vanilla JS + DOM), CodeMirror 6, Vite para dev/build, Express para API y runners.
- **Plataforma objetivo**: Linux (Fedora/Debian). El servidor debe enlazar a **127.0.0.1**, no exponer la app a la red sin reflexión explícita de seguridad.

Si añades una capacidad nueva (nuevo lenguaje, nueva API, nuevo panel), actualiza este skill o los skills de autoría para que el futuro tú (o una IA) no tenga que releer todo el código.

## Arquitectura de alto nivel

```
┌─────────────────────────────────────────────────────────────────┐
│  Navegador (http://localhost:5173)                               │
│  Vite dev server + HMR                                           │
│    src/main.js — orquesta: sidebar, editor, consola, galería,    │
│      teoría, ejercicios, diálogos, DB inspector                  │
│    src/components/* — UI por feature                             │
│    src/editor/* — Vim, diagnostics, lenguajes CM6                │
│    src/utils/api.js — fetch JSON + SSE                         │
└───────────────────────────┬─────────────────────────────────────┘
                            │ HTTP proxy /api → localhost:3000
┌───────────────────────────▼─────────────────────────────────────┐
│  Node (server.js) — Express en puerto 3000                      │
│    Rutas REST: tree, example, theory, create, run, stop, clean, … │
│    POST /api/run — SSE (stdout/stderr, fases, done)             │
│    Runners: escriben temp dir, spawn procesos; Docker/Podman; DB │
│    material/ — lectura/escritura solo bajo validación de path   │
└─────────────────────────────────────────────────────────────────┘
```

**Flujo típico al pulsar Run**

1. Cliente envía `POST /api/run` con el cuerpo del ejemplo parseado (virtual files + frontmatter).
2. Si hay `database:` en el frontmatter, el servidor prepara una base dedicada (ver skill database).
3. Se elige un runner según `language` (Go, C, Rust, Node, TypeScript, …).
4. El runner escribe archivos en un directorio bajo `/tmp/learn-systems/…`, ejecuta el compilador/intérprete, reenvía líneas por SSE.
5. Al terminar, el cliente muestra el código de salida y, si aplica, información de DB para el inspector.

## Stack y convenciones obligatorias

| Tema | Convención |
|------|-------------|
| Módulos | `type: module` en `package.json`; imports con sufijo `.js` |
| FS en servidor | `fs/promises` — **no** `readFileSync` en código nuevo |
| CSS | Ficheros numerados en `src/styles/` (01-base, 02-layout, …) |
| Seguridad | Resolver rutas con `path.resolve` y comprobar prefijo `MATERIAL_DIR` / tmp autorizado |
| Diálogos HTML | `<dialog>`: para centrado usar `margin: 0` + posicionamiento; **no** forzar `display: flex` en el selector base del diálogo (rompe `display:none` cuando está cerrado); el preview usa flex solo con `[open]` |

## Mapa de directorios (código)

| Ruta | Rol |
|------|-----|
| `server.js` | Express, todos los endpoints, integración runners, SSE, create, favoritos, DB |
| `vite.config.js` | Proxy `/api` → 3000, entrada HTML |
| `index.html` | Shell: sidebar, toolbar, workspace, consola, diálogos |
| `src/main.js` | Estado global: ejemplo actual, topic, árbol, sesión, handlers Run/Stop |
| `src/components/Editor.js` | CodeMirror, tabs, archivos virtuales, solución, locked |
| `src/components/Console.js` | Salida SSE, tabs Consola/DB, resize |
| `src/components/Sidebar.js` | Árbol material, menús crear/preview |
| `src/components/CreateDialog.js` | Crear capítulo/sección/topic/ejemplo/ejercicio/DB |
| `src/components/ExercisePanel.js` | Instrucciones, pistas, reset |
| `src/components/DatabaseInspector.js` | Tab DB post-run |
| `src/components/Gallery.js` / `TheoryViewer.js` | Galería y teoría |
| `src/config/exampleTemplates.js` | Plantillas y builders (`buildExerciseMarkdown`, `buildDatabaseExampleMarkdown`) |
| `src/utils/api.js` | Cliente HTTP + lectura SSE; `runClean()` → `POST /api/clean` |
| `src/utils/buildCleanDetect.js` | `shouldShowCleanButton(language, virtualFiles)` para el boton Clean tmp |
| `src/utils/markdown/` | `parseFrontmatter`, parsers de ejemplos, constantes |
| `src/utils/runner/` | `databaseManager.js` (`getContainerCli`); `buildSystemRunner.js` (`runMake`, `runCmake`, `cleanMake`, `cleanCmake`); `dockerRunner.js` (`runDocker`) |
| `src/editor/` | Vim, diagnostics, completions, hop, idiomas CM6 |

## API HTTP (referencia)

Todas bajo prefijo `/api` (el cliente usa `fetchJSON('/tree')` → `GET /api/tree`).

| Método y ruta | Uso breve |
|---------------|-----------|
| `GET /tree` | Árbol de `material/` para el sidebar |
| `GET /example?path=` | Contenido crudo del `.md` del ejemplo |
| `GET /theory?topic=` | Contenido de `main.md` del topic |
| `POST /run` | Cuerpo JSON del ejemplo parseado; respuesta **SSE** (no JSON único) |
| `POST /stop` | `{ runId }` para abortar run |
| `POST /clean` | Mismo cuerpo util que `/run` pero solo `language: make` \| `cmake`; ejecuta `make clean` o `cmake --build … --target clean` en el tmp del hash; respuesta JSON `{ code, stdout, stderr }` |
| `POST /create` | Crear capítulo/sección/topic/ejemplo (ver skill example) |
| `GET/POST/DELETE` `/favorites`, `/pending`, `/hidden` | Listas persistidas en dotfiles en la raíz del proyecto |
| `GET /vim-shortcuts` | YAML de atajos Vim |
| `GET /health` | Comprobación de entorno |
| `GET /db/health`, `GET /db/templates`, `POST /db/inspect`, `POST /db/query` | Integración DB (ver skill database) |

## Runners (concepto)

En `server.js` (y módulos que importe), cada **runner** recibe el objeto parseado del ejemplo y:

- Calcula un **hash** estable de los archivos para directorios temporales y cachés.
- Escribe **virtual files** en un directorio de trabajo.
- Lanza **subprocess** (`go`, `gcc`, `cargo`, `node`, `npx tsx`, …) con variables de entorno adecuadas.
- Opcionalmente recibe `dbEnv` si el ejemplo declara `database:`.

**Cachés compartidos** (reducen tiempo entre ejecuciones): directorios bajo `/tmp/learn-systems/` para Cargo, Go modules, npm, etc. Ver comentarios en `server.js` y README.

## Comportamiento UI que suele romperse al refactorizar

- **Sidebar**: si un topic tiene ejemplos, el clic en la fila del topic **solo expande/colapsa** la lista de ejemplos; **no** llama a `onTopicSelect` ni carga galeria/teoria. Para cargar contenido hay que abrir un **ejemplo** concreto o usar Galeria/Teoria cuando el topic ya este en contexto.
- **Ejemplo activo**: `Sidebar.setActiveExample(examplePath | null)` marca la fila `.tree-example` con `data-example-path` y la clase `tree-example-active`; tras `render(tree)` conviene rellamar con `currentExamplePath` para no perder el resaltado. Se invoca desde `_loadExample` y al abrir topic/galería (`setActiveExample(null)` según flujo).
- **Galería**: el botón puede reutilizar `currentTopicPath` si ya hay ejemplo abierto — comprobar `_loadTopic` en `main.js`.
- **Preview**: highlight.js + tabs por archivo virtual; cerrar con listener que no fuga.
- **Consola**: posición derecha/abajo persistida; tab DB solo visible cuando el run expone `dbInfo`; boton **Clean tmp** (`#btn-console-clean-build`) visible solo si `shouldShowCleanButton` (Make con `clean:` / CMake).

## Persistencia local del editor (`main.js`)

- **Clave**: `learn-systems:exercise:<ruta-relativa-material>` (el nombre `exercise:` es histórico; aplica a **todos** los ejemplos, no solo a `exercise: true` en frontmatter).
- **Valor JSON**: `{ snapshotHash, files }`
  - **`snapshotHash`**: `hashExampleFilesSnapshot(parsed.virtualFiles)` al **abrir** el ejemplo — firma del contenido servido por `GET /api/example`.
  - **`files`**: salida de `editor.getFiles()` (tabs actuales).
- **Al cargar**: si existe guardado y `saved.snapshotHash === diskSnapshot`, se usa `saved.files`; si no, se cargan los virtual files del parse y se borra la clave antigua (formato legado o material desactualizado).
- **Al guardar** (Ctrl+S, `:w`, y antes de Run): se escribe el payload con el `snapshotHash` capturado al load (`_snapshotHashAtLoad`).
- **Reset ejercicio**: `_clearExerciseState(examplePath)` + `editor.resetToOriginal()` elimina la clave para ese path.

**Virtual files en disco**: `writeVirtualFiles(dir, files)` en `server.js` hace `path.join(dir, file.path)` y `mkdir` recursivo del directorio padre. No valida `..` de forma explícita; depende de la normalización de Node (ver README y skill de ejemplo sobre rutas).

## Cómo extender el proyecto

1. **Nuevo lenguaje en el editor**: `src/editor/languages.js`, tema, diagnostics si aplica.
2. **Nuevo runner**: función en `server.js` o módulo dedicado; registrar en el switch que elige runner según `language`.
3. **Nueva clave de frontmatter**: añadir a `KNOWN_METADATA_KEYS` en `src/utils/markdown/constants.js` y documentar en skills de ejemplo.
4. **Nuevo tipo de contenido en `material/`**: valorar `POST /api/create` y `buildTree` en servidor.

## Tests

- `npm test` ejecuta `node --test` (si hay tests en el repo). Añadir tests bajo `test/` o junto a módulos según convención del proyecto.

## Reglas finales

1. Cambios **pequeños y enfocados**: no refactor masivo salvo tarea explícita.
2. Mantener **coherencia** con el estilo existente (nombres, sin abstracciones innecesarias).
3. Tras cambiar contratos API o frontmatter, **actualizar skills** de autoría.
