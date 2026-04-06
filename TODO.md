# TODO — LearnSystems

Roadmap basado en `GUIA_LEARN_SYSTEMS.md` y `learnWeb/` como referencia.

---

## Historial de versiones

| Versión | Enfoque principal |
|--------|-------------------|
| **1.0** | Primera version estable del producto: mismo alcance funcional que 0.6; documentacion de **alcance** frente al temario (`THEORY/ALCANCE_APP_LEARNSYSTEMS.md`); contenido **THEORY** en repo; version bump en `package.json`, README y skills |
| **0.6** | Docker en `material/`: **Compose** en virtual files (Fase 12.7), **pre-pull** de imagenes al arrancar (12.8, `LEARN_SYSTEMS_DOCKER_PULL_IMAGES`), **`/api/health`** con disponibilidad de Compose; payload cliente `docker_compose_*`; ejemplo `ex02-docker-compose`; skills y README alineados |
| **0.5** | Fase 16 en `material/` (ch08 `top01-syllabus`), `POST /api/clean` + boton **Clean tmp** (Make/CMake), `buildCleanDetect.js`, documentacion sidebar/tmp/cache y skills/README ampliados |
| **0.4** | DB + Make/CMake, inspector SQL, persistencia con snapshotHash, sidebar ejemplo activo, skills/README ampliados, material Go/TS multi-archivo y ch06–ch07 |
| **0.3** | Creación de contenido, archivos por ejemplo, preview con sintaxis, UX sidebar/galería/diálogos |
| **0.2** | Vim (indicador, visual block, shortcuts), consola redimensionable, tabs ocultos, cachés Node/Rust |
| **0.1** | MVP, multi-file, runners, galería, ejercicios, favoritos/pending |

---

## Fase 1: MVP minimo (Go single-file) ✅

- [x] Setup del proyecto (`package.json`, `vite.config.js`, `index.html`, `server.js`)
- [x] Parser de Markdown con frontmatter (`src/utils/markdown/`)
- [x] Runners de Go/C/Rust/Node con temp dirs y hash SHA-256
- [x] Endpoint `/api/run` con SSE + `/api/stop`
- [x] Editor con CodeMirror 6 + One Dark theme
- [x] Panel de consola con streaming + boton copiar al clipboard
- [x] Cliente HTTP + SSE (`src/utils/api.js`)

---

## Fase 2: Multi-archivo ✅

- [x] Parser de virtual files (`## @file`, `## @lang`, `## @role`)
- [x] Tabs en el editor (un tab por virtual file)
- [x] Go multi-file con `go.mod` + cache `GOMODCACHE`
- [x] Rust multi-file con Cargo + cache `CARGO_HOME` / `CARGO_TARGET_DIR` + hash estable
- [x] C multi-file con headers y `build:` custom
- [x] Node multi-file con `package.json` + cache npm (`.pkg-installed`)

---

## Fases 3-5: Todos los lenguajes ✅

- [x] C: `gcc` single/multi, headers, libraries, cflags
- [x] Rust: `rustc` single, Cargo multi, release mode
- [x] Go: `go run` single, `go mod tidy` + multi
- [x] Node: `node`/`tsx`, package.json, entrada dinámica (`main.js` / `index.js`)
- [x] Soporte CodeMirror: C, Rust, Go, JS/TS, Dockerfile, YAML, SQL, TOML, Shell

---

## Fase 6: Contenido y galeria ✅

- [x] `buildTree()` + `GET /api/tree` + Sidebar
- [x] Gallery con cards + stage badges
- [x] TheoryViewer con marked + highlight.js + exercise embeds `[[exercise:...]]`
- [x] Contenido inicial en `material/`

---

## Fase 7: Ejercicios ✅

- [x] ExercisePanel con instrucciones + hints revelables
- [x] Locked files (read-only) con indicador visual
- [x] Solution files (tab revelable con estilo diferenciado)
- [x] Persistencia del ejercicio en localStorage + reset
- [x] Ejemplos con ejercicios en Go y otros

---

## Fase 8: Persistencia ✅

- [x] Favoritos: API backend + UI (toolbar + `FavoritesDialog`)
- [x] Pending: API backend + UI + show on startup
- [x] Hidden chapters: API + sidebar
- [x] Session restore basico (localStorage)

---

## Fase 9: Editor avanzado y Vim ✅

- [x] Vim mode (`@replit/codemirror-vim`) + toggle persistente
- [x] `drawSelection` + `allowMultipleSelections` (visual / visual block)
- [x] Ex commands `:run` `:save` `:next` `:prev` `:noh`; leader + atajos DOM (`vimSupport.js`)
- [x] `vim-shortcuts.yaml` + clipboard bridge
- [x] HopWord (`Space S`), indentación detectada por archivo
- [x] Diagnostics: gcc, rustc, go, node
- [x] Snippets por lenguaje (`completions.js`)
- [x] Consola: redimensionar, maximizar (`leader t`), posición inferior/derecha

---

## Fase 10: Productividad, creación de contenido y UX (v0.3) ✅

- [x] **Crear material**: `CreateDialog`, `src/config/exampleTemplates.js`, `POST /api/create`
- [x] **Archivos en el ejemplo**: añadir / renombrar / eliminar, menú contextual en tabs, `file-dialog`
- [x] **Breadcrumb** del ejemplo activo en la toolbar
- [x] **Preview** desde sidebar (pestañas por archivo, highlight.js, modal centrado; `display` solo con `[open]`)
- [x] **Sidebar**: clic en tópico con ejemplos = solo expandir/colapsar (como la flecha); íconos de lenguaje desde frontmatter
- [x] **Galería**: botón “Galería” carga el tópico vía `fetchTree` + `_loadTopic` cuando ya hay `currentTopicPath` (p. ej. tras abrir un ejemplo)
- [x] **Diálogos**: favoritos/pendientes/crear centrados en viewport (`dialog { margin: 0 }` + transform)
- [x] Menú contextual: expandir/colapsar **recursivo** en capítulo/sección

---

## Fase 11: Bases de datos ✅

- [x] **11.1** `docker-compose.yml` con postgres + mysql (puertos 5433, 3307)
- [x] **11.2** `src/utils/runner/databaseManager.js`
- [x] **11.3** Frontmatter `database`, `db_schema`, `db_seed` integrado en runners
- [x] **11.4** Templates iniciales en `db-templates/`
- [x] **11.5** Endpoints `/api/db/*`
- [x] **11.6** `src/components/DatabaseInspector.js`

---

## Alineacion con `THEORY/BLOQUE_*.md` (temario personal)

Los archivos `THEORY/B03_.../BLOQUE_03.md` … `B07_.../BLOQUE_07.md` describen el curso objetivo. **`THEORY/` no se enlaza con `material/`**: es referencia y laboratorios en terminal; la navegacion y los runs de la app usan **solo** `material/`.

La app **actual** cubre **bien** la parte «escribir codigo y ejecutarlo en Linux» para C, Rust, Go y Node (single/multi, `build:` en C, Cargo, etc.), mas DB y creacion de material.

**Huecos importantes** para cubrir **todo** el temario tal cual:

| Bloque | Temario (resumen) | Cobertura actual | Falta principal |
|--------|-------------------|------------------|-----------------|
| **B03** Fundamentos C | GCC, GDB, Valgrind, ASan, lenguaje C completo | Ejecucion con `gcc` + flags/`build:`/`libraries:`; diagnostics basicos | **GDB, Valgrind, strace, ASan** son herramientas de **terminal** (documentar en teoria; no hace falta integrarlas en la app). Bibliotecas **estaticas/dinamicas** (`ar`, `-shared`, `dlopen`) requieren flujos de **build** mas ricos o Make. |
| **B04** Sistemas de compilacion | **Make**, **CMake**, **pkg-config** | `language: make` / `language: cmake`, `pkg_config` en env | Temario completo de Make/CMake sigue en teoria; mas plantillas y proyectos grandes segun necesidad. |
| **B05** Fundamentos Rust | rustup, Cargo, toolchain, crates | Cargo multi-file, cache | **rustfmt/clippy/cargo-expand** en teoria o comandos externos; Tokio/async **si** el `Cargo.toml` del ejemplo declara deps (ya soportado). |
| **B06** Sistemas en C | syscalls, fork, pthreads, sockets, IPC, epoll | `gcc` + `-lpthread` etc. via `build:`/`libraries:` | Proyectos **multi-fichero** OK; servidores largos / **timeouts** revisar; **strace** externo. |
| **B07** Sistemas en Rust | threads, Tokio, FFI, unsafe | Cargo con deps | **bindgen/cbindgen** implican build extra; **Miri/TSan** externos. |

**Conclusion**: Make y CMake estan soportados como runners (Fase 15). **pkg-config** inyecta `CFLAGS`/`LDFLAGS`/`LDLIBS` en el entorno del `make`/`cmake`. El resto del temario encaja con mejoras menores o con practicas fuera de la app (depuradores y analizadores).

---

## Fase 15: Make, CMake y pkg-config (curso THEORY B04) ✅

Objetivo: que un ejemplo pueda consistir en un `Makefile` o un proyecto CMake y ejecutarse con `make` / `cmake --build` en un directorio temporal (como el resto de runners).

- [x] **15.1** Convencion: `language: make` | `language: cmake` + `mode: multi-file` (ver `src/utils/runner/buildSystemRunner.js`)
- [x] **15.2** Runner **Make**: `make` con `make_flags` (default `-j4`) y `make_target` opcional; `entry` = binario a ejecutar (default `hello`)
- [x] **15.3** Runner **CMake**: `cmake -S . -B <dir>` + `cmake --build <dir> --parallel`; `cmake_build_dir` (default `build`), `cmake_generator`, `cmake_args`
- [x] **15.4** **pkg-config**: frontmatter `pkg_config: zlib` (o varios separados por espacio/coma) → `CFLAGS`/`LDFLAGS`/`LDLIBS` en el entorno del `make`/`cmake`
- [x] **15.5** Editor: `@lang makefile` / `make` y `@lang cmake` (resaltado en `languages.js`)
- [x] **15.6** `exampleTemplates.js`: plantillas `make-hello`, `cmake-hello` (categoria **Make / CMake** en Nuevo ejemplo)
- [x] **15.7** `CreateDialog`: categoria **Make / CMake** en el dialogo de plantillas (no flujo separado)
- [x] **15.8** Skills + README: `skills/learnsystems-example-authoring/SKILL.md` (seccion Make/CMake) y parrafo en README (plantillas)
- [x] **15.9** Material: `material/ch07-testing/sec01-make-cmake/top01-hello/` (topic **testing** + ejemplos `ex01-make-hello`, `ex02-cmake-hello`)

---

## Fase 16: Syllabus THEORY — herramientas externas y polish ✅

El temario largo vive en **`THEORY/BLOQUE_*.md` y capítulos** como **referencia** (lectura, laboratorios en terminal). **No** hay plan de importar ni enlazar ese arbol con `material/`: la app sigue usando solo `material/` para navegacion y ejecucion.

### Ya cubierto en v0.5 (base para seguir el syllabus con la app)

- [x] Fases **11** y **15**: Postgres/MySQL + `db-templates` + inspector DB; Make, CMake y `pkg_config` para contenido tipo **B04** y SQL
- [x] **Guardado en navegador** con `snapshotHash` (al cambiar el `.md` en disco no persiste codigo viejo en `localStorage`)
- [x] **Sidebar**: resaltado del **ejemplo activo** en el arbol (`tree-example-active`); clic en topic con ejemplos = solo expandir/colapsar (documentado en README y skills)
- [x] **README** y **skills** (`learnsystems-*`): virtual files, guardado, rutas, runners, DB, estructura `ch/sec/top`, cache/temp, API **`POST /api/clean`**
- [x] **Material** orientativo: Go multi-paquete local, TypeScript multi-file, ch06 (DB), ch07 (Make/CMake)
- [x] **Fase 16** (`ch08-fase16/sec01-syllabus/top01-syllabus/`): tabla de herramientas externas en `main.md`, ejemplos C/Make/CMake de enlace + timeout (`ex06`/`ex07`)
- [x] **Limpieza Make/CMake**: `cleanMake` / `cleanCmake` en `buildSystemRunner.js`, cliente `shouldShowCleanButton` + boton **Clean tmp** en consola (`Console.setCleanBuildVisible`, `Editor.onVirtualFilesChange`)

### Completado (detalle material `ch08-fase16/sec01-syllabus/top01-syllabus/`)

- [x] **16.1** Tabla en `main.md` del topic: GDB, Valgrind, ASan, strace, cargo clippy/miri (solo referencia de terminal)
- [x] **16.2** Ejemplos **ex01–ex05**: estatica `.a`, `.so` + rpath, dlopen, CMake SHARED, Make + `.a`
- [x] **16.3** Ejemplos **ex06–ex07** (`timeout_ms: 20000`) + parrafo en **README** (`LEARN_SYSTEMS_TIMEOUT`, comprobacion)

---

## Fase 12: Docker como topic (sandbox de ejecucion)

**Objetivo**: que un ejemplo `.md` pueda describir un **contexto Docker** (Dockerfile y/o archivos de apoyo), construir una imagen y ejecutar un contenedor **aislado**, reutilizando la consola SSE. Sirve de base para acercar herramientas del temario (GDB, strace, entornos con toolchain fija) **sin** dar shell libre al host.

**Por que**: el temario `THEORY/BLOQUE_*.md` asume muchas herramientas de sistema; un contenedor por run limita superficie y permite imagenes con herramientas preinstaladas (ver discusion previa: no basta con una “terminal virtual” en el front).

**Dependencias**: Docker o Podman con API de linea de comandos compatible (`docker` en `PATH` o variable de entorno documentada). Linux; red solo localhost salvo decision explicita.

### Ruta recomendada (orden de implementacion)

1. **Contrato y parser**: nuevo `language` (p. ej. `docker`) o claves en frontmatter (`dockerfile:`, `docker_context`, `docker_run_args`, `timeout_ms`). Parser en `src/utils/markdown/` + `KNOWN_METADATA_KEYS`.
2. **Runner minimo**: `src/utils/runner/dockerRunner.js` — escribir virtual files a un directorio de build, `docker build` (tag unico por hash de contenido), `docker run --rm` con timeout y captura stdout/stderr. Sin compose aun.
3. **Red aislada**: crear/usar red Docker **`learn-systems-net`** (idempotente al arrancar o antes del primer run); contenedores del runner solo en esa red; sin publicar puertos al host salvo opt-in muy acotado.
4. **Integracion servidor**: registrar runner en `server.js` (mismo patron que `runMake`), SSE, abort con `/api/stop` si aplica.
5. **Integracion cliente**: payload en `main.js`, boton Run; mensajes de error claros si Docker no esta disponible.
6. **Cleanup**: tras cada run, eliminar contenedor ( `--rm` ); opcional `docker image rm` de la tag del hash si se quiere no acumular imagenes; documentar politica.
7. **docker-compose.yml** (opcional / subfase): multi-servicio solo si hace falta; mas complejo — dejar como **12.x** despues del flujo Dockerfile+run estable.
8. **Pre-pull**: al arranque del servidor, lista configurable de imagenes base (env o config) para `docker pull` en segundo plano; fallo no fatal.
9. **Templates**: carpeta `docker-templates/` con Dockerfiles minimos y snippet en `exampleTemplates.js` + entrada en CreateDialog.
10. **Material + docs**: un topic de prueba en `material/`, parrafos en **README** y **skills** (`learnsystems-example-authoring`, `learnsystems-repo-editing`).

### Checklist

- [x] **12.1** Frontmatter + parser: `language: docker`, `KNOWN_METADATA_KEYS` (`docker_file`, `docker_build_timeout_ms`, `docker_keep`, …)
- [x] **12.2** `dockerRunner.js`: build + run, timeout, `--rm`, logs a SSE
- [x] **12.3** Red **`learn-systems-net`** y uso en `docker run` (env `LEARN_SYSTEMS_DOCKER_NETWORK`)
- [x] **12.4** `server.js`: `pickRunner('docker')`, `getContainerCli()` exportado desde `databaseManager.js`, health lista `docker`/`podman`
- [x] **12.5** Cliente: payload en `main.js` (docker_*); error claro si falta CLI (lanza desde runner)
- [x] **12.6** Cleanup: `docker rmi` de la tag salvo `docker_keep`; contenedor `--rm`
- [x] **12.7** (Opcional) Soporte **`docker-compose.yml`** en el mismo modelo de virtual files
- [x] **12.8** (Opcional) Pre-pull de imagenes base al arrancar
- [x] **12.9** `docker-templates/hello-alpine/` + plantilla **docker-hello** en CreateDialog (categoria Docker)
- [x] **12.10** README (seccion Docker) + ejemplo `material/ch09-docker/sec01-dockerfile/top01-hello/` — **skills**: ampliar cuando se estabilice la API

---

## Fase 13: Polish

- [ ] **13.1** Filtros en galeria (por stage, tag, importance)
- [ ] **13.2** Panels lado a lado (2+ archivos)
- [ ] **13.3** ANSI colors en consola
- [ ] **13.4** Live reload opcional (auto-run al guardar)

---

## Fase 14: Calidad

- [ ] **14.1** Tests con `node --test`
- [ ] **14.2** Health check completo al arrancar
- [ ] **14.3** Error messages amigables
- [ ] **14.4** Documentacion (FOR_AI.md, AGENTS.md, skills/)

---

## Notas

- **Plataforma**: solo Linux (Fedora 39+, Debian 12+)
- **Stack**: Vite + Express + CodeMirror 6 + JS vanilla
- **Async I/O**: `fs/promises` siempre, nunca `readFileSync`
- **Modules ES**: `type: module` en package.json
- **Bind a 127.0.0.1**: no exponer el servidor a la red
- **Referencia**: `learnWeb/` para decisiones de arquitectura
