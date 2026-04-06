---
name: learnsystems-example-authoring
description: >-
  Guía detallada: ejemplos .md ejecutables, frontmatter, virtual files (rutas, subdirectorios,
  segmentos ..), guardado en navegador con snapshotHash, entry por lenguaje (Go con go.mod),
  varios paquetes locales sin dependencias externas, ejercicios, CreateDialog, API /api/create,
  galería, sidebar con ejemplo activo, Clean tmp (Make/CMake), convenciones de nombre.
---

# Skill: LearnSystems Example Authoring

Guía para **crear y mantener ejemplos ejecutables** en LearnSystems. El material vive en `material/` como archivos `.md`; el servidor los parsea, el editor los muestra como tabs y los runners los ejecutan.

**Versión de referencia del proyecto:** **1.0** (Dockerfile y Compose opcional en `language: docker`; ver `README.md`).

Este skill es **didáctico y operativo**: está pensado para un uso personal de aprendizaje; el sistema puede cambiar — cuando cambies el formato, actualiza también `GUIA_LEARN_SYSTEMS.md` o este archivo.

## Relación con otros skills

| Skill | Cuándo leerlo |
|-------|----------------|
| `learnsystems-theory-authoring` | Teoría en `main.md`, embeds `[[exercise:...]]` |
| `learnsystems-database-authoring` | `database:`, Docker, Postgres/MySQL |
| `learnsystems-repo-editing` | Cambiar parsers, API o runners en código |

## Ubicación en el disco

Convención de carpetas:

```text
material/<chapter>/<section>/<topic>/
  main.md              ← teoría (opcional)
  examples/
    ex01-descripcion.md
    ex02-ot.md
```

- **Chapter**: `chNN-nombre-corto` (p. ej. `ch01-go-basics`).
- **Section**: `secNN-nombre`.
- **Topic**: `topNN-nombre` — aquí vive **un** `main.md` y la carpeta **`examples/`**.

El **path relativo a `material/`** identifica el topic en la API (`topicPath` en el cliente).

## Nombres de archivo de ejemplo

- Prefijo numérico automático si creas desde la app: `ex01-`, `ex02-`, … (el servidor usa `getNextPrefix` sobre el directorio `examples/`).
- Tras el prefijo, un **slug** derivado del nombre que escribes: minúsculas, guiones, sin caracteres raros.
- Ejemplos manuales: respeta el patrón `exNN-algo.md` para orden estable en sidebar y galería.

## Formas de crear un ejemplo

### 1. Manual (editor externo o Git)

Crea el `.md` en `examples/` siguiendo las secciones de formato más abajo. Recarga el árbol en la app (o reinicia) si no ves el archivo.

### 2. Desde la app: «Nuevo ejemplo»

Clic derecho en la fila del **topic** (sidebar) → **Nuevo ejemplo** → nombre + plantilla → `POST /api/create` escribe el archivo.

Plantillas definidas en `src/config/exampleTemplates.js` (`TEMPLATES`). Categorías en la UI: Go, C, Rust, Node/TS, Ejercicios.

### 3. Desde la app: «Nuevo ejercicio»

Mismo menú contextual → **Nuevo ejercicio**. No es un «ejemplo genérico»: genera frontmatter `exercise: true`, instrucciones, pistas y código inicial mediante `buildExerciseMarkdown()`.

**No requiere Docker.

Campos típicos del formulario:

- Nombre del archivo (slug) y título del ejercicio.
- Instrucciones y pistas en áreas de texto: se normalizan a una sola línea en frontmatter uniendo párrafos con `||` (separator usado por `ExercisePanel`).
- Opcional: archivos bloqueados (comma-separated paths de virtual files).
- Opcional: insertar `[[exercise:exNN-slug.md]]` al final de `main.md` del topic (`appendTheoryEmbed` en el POST).

### 4. Desde la app: «Nuevo ejemplo (base de datos)»

Ver skill **database**. Genera Node multi-file con `database:`, `db_schema:`, dependencias `pg` o `mysql2`.

### 5. Archivos extra en un ejemplo ya abierto

Con un ejemplo cargado en el editor: botón **+** en la barra de tabs o menú contextual del tab → **Nuevo archivo**. El editor actualiza los **virtual files en memoria** para el siguiente Run.

### 6. Guardado en el navegador (`Ctrl+S`, `:w` y Run)

**No** escribe el `.md` en `material/`: el material “oficial” sigue siendo el archivo del repo.

**Sí** persiste el estado del editor en **`localStorage`** (clave `learn-systems:exercise:<ruta-del-ejemplo>`) para **cualquier** ejemplo abierto:

| Acción | Efecto |
|--------|--------|
| **Ctrl+S** / **:w** | Guarda `{ snapshotHash, files }` con el contenido actual de las tabs. |
| **Run** (antes de ejecutar) | Llama al mismo guardado para que el servidor reciba lo que ves en pantalla. |

**`snapshotHash`**: firma estable del árbol virtual **tal como viene del `.md` en disco** al abrir el ejemplo (pares `path` + `code` ordenados por ruta, serializados con `JSON.stringify`). Al volver a abrir el mismo ejemplo:

- Si **`saved.snapshotHash === hash(actual del servidor)`**, se restauran tus **ediciones** guardadas.
- Si **no coinciden** (el `.md` cambió en el repo: corrección de bug, nuevo archivo, etc.), se **descarta** el guardado antiguo y se cargan los virtual files **frescos** del servidor. Así no reaparece código obsoleto en localStorage.

**Formato legado**: guardados antiguos que eran solo un **array** de archivos (sin `snapshotHash`) se ignoran y se borran la clave al detectarlos.

**Resetear ejercicio** (panel de ejercicio): borra la clave y vuelve al parse original del `.md`.

Para **publicar** cambios definitivos en el curso, edita el `.md` en el repo (o pega desde la app) y haz commit.

### 7. Rutas virtuales y subdirectorios

En `## @file ruta/relativa`, las barras `/` definen carpetas bajo el directorio temporal del run; el servidor crea la jerarquía con `mkdir` recursivo (no hace falta declarar carpetas vacías).

**Segmentos `..`**: Node **normaliza** la ruta (p. ej. `a/b/../c` → `a/c`). Una ruta que, normalizada, **sale** del directorio del run (p. ej. prefijo `../` respecto al hash) puede escribir **fuera** del árbol del ejemplo; no es el patrón recomendado. Para un archivo en la **raíz** del proyecto virtual, usa `nombre.ext` sin prefijos que escapen.

Detalle adicional en el **README** del repo (sección *Archivos virtuales y subdirectorios*).

### 8. Make y CMake

- `language: make` o `language: cmake` con **`mode: multi-file`** y archivos virtuales (`Makefile` + fuentes, o `CMakeLists.txt` + fuentes).
- Tras compilar, el runner ejecuta el binario indicado en **`entry`** (por defecto `hello` para Make, `build/hello` para CMake con `cmake_build_dir: build`).
- Opcional: **`make_target`**, **`make_flags`** (p. ej. `-j4`), **`cmake_build_dir`**, **`cmake_generator`**, **`cmake_args`**, **`pkg_config`** (nombres de paquetes para `pkg-config`; se inyectan `CFLAGS`/`LDFLAGS`/`LDLIBS` en el entorno de `make`/`cmake`).
- Los **Makefiles** deben usar **tabuladores** reales en las recetas (no espacios).
- Codigo del servidor: `src/utils/runner/buildSystemRunner.js` (`runMake`, `runCmake`). Plantillas: `make-hello`, `cmake-hello` en `exampleTemplates.js`.

#### Limpieza de artefactos (consola: **Clean tmp**)

Los compiladores dejan **`.o`**, bibliotecas, carpetas `build/`, etc. en el directorio temporal del run (`/tmp/learn-systems/<hash>/`, o `LEARN_SYSTEMS_TMP`). No son virtual files en el `.md` salvo que los declares con `## @file`.

- **Cliente** (`src/utils/buildCleanDetect.js`): decide si mostrar el boton **Clean tmp** en la cabecera de la consola.
  - **Make**: hace falta un archivo cuyo nombre sea `Makefile`, `makefile` o `GNUmakefile` y cuyo contenido incluya una **regla** `clean:` (linea que coincide con `^\s*clean\s*:` en multilinea). Si no hay objetivo `clean`, el boton no aparece.
  - **CMake**: el boton se muestra siempre para `language: cmake` (CMake genera el target `clean` tras `cmake -B`). Si el usuario pulsa **Clean tmp** antes de haber ejecutado el ejemplo al menos una vez, puede no existir aun el directorio de build: el servidor escribe un mensaje en stderr pidiendo ejecutar antes.
- **Servidor**: `POST /api/clean` con el mismo JSON util que un run (`language`, `virtualFiles`, `cmake_build_dir`, `pkg_config`, `timeout_ms`, …). Respuesta `{ code, stdout, stderr }` (no SSE).
  - **Make**: escribe los virtual files en el mismo `hash` que un Run y ejecuta **`make clean`** (`cleanMake` en `buildSystemRunner.js`).
  - **CMake**: **`cmake --build <cmake_build_dir> --target clean`** (`cleanCmake`).
- **UI**: `Console.setCleanBuildVisible`, boton `#btn-console-clean-build` en `index.html`; el editor notifica cambios de contenido (`onVirtualFilesChange` en `Editor.js`) para recalcular si el Makefile sigue teniendo `clean:`.
- Mas detalle operativo: seccion **Cache y directorio temporal** y subsecciones Make/CMake en el **README** del repo.

### 9. Docker (`language: docker`, Fase 12)

- Multi-file con al menos **`Dockerfile`** (u otra ruta con **`docker_file`**). El servidor usa **`docker`** o **`podman`** (`getContainerCli()` en `databaseManager.js`), crea la red **`learn-systems-net`** si no existe, hace **`build`** y **`run --rm`** en esa red.
- Frontmatter util: **`docker_build_timeout_ms`**, **`timeout_ms`** (run), **`docker_keep`**, **`args`** (argumentos tras el nombre de imagen).
- Codigo: `src/utils/runner/dockerRunner.js`. Plantilla **docker-hello**; material de ejemplo: `material/ch09-docker/.../top01-hello/`. Detalle en **README** (subseccion Docker).

### 10. Fase 16 (syllabus: enlace C, timeout, referencia de terminal)

Topic **`material/ch08-fase16/sec01-syllabus/top01-syllabus/`**:

- **`main.md`**: tabla **herramienta → comando** para GDB, Valgrind, ASan, strace, cargo clippy/miri — uso en **terminal del sistema**; LearnSystems no las lanza.
- **Ejemplos** `ex01`–`ex05`: C con `build:` y `ar` (`.a`), `.so` + `-rpath`, `dlopen` (`-ldl`), CMake `add_library(... SHARED)`, Makefile con `.a` (recetas con **tabulador**).
- **`ex06` / `ex07`**: Go y C con espera ~12 s y **`timeout_ms: 20000`** en frontmatter para no chocar con el timeout por defecto del servidor (~10 s salvo `LEARN_SYSTEMS_TIMEOUT`).
- Comprobacion manual: seccion **Fase 16** en el **README** del repo.

---

## Formato: single-file (legacy)

Un único bloque de código tras un encabezado de sección reconocido por lenguaje:

```markdown
---
language: go
example_description: "Hola mundo"
example_stage: minimal
---

# Go

```go
package main

import "fmt"

func main() {
    fmt.Println("Hola")
}
```
```

**Encabezados** que el parser asocia a `language` (ver `LANGUAGE_BLOCK_HEADERS` en `src/utils/markdown/constants.js`):

| `language` frontmatter | Encabezados típicos del bloque |
|------------------------|--------------------------------|
| `c` | `# C` |
| `rust` | `# Rust` |
| `go` | `# Go` |
| `node` / `javascript` | `# Node`, `# JavaScript`, `# Node.js` |
| `typescript` | `# TypeScript` |
| `docker` | `# Dockerfile`, `# Docker` |

## Formato: multi-file (virtual files)

Secciones con directivas **antes** de cada bloque de código:

```markdown
---
language: rust
mode: multi-file
entry: src/main.rs
---

## @file Cargo.toml
## @lang toml
## @role manifest

```toml
[package]
name = "exercise"
version = "0.1.0"
edition = "2021"
```

## @file src/main.rs
## @lang rust
## @role entry

```rust
fn main() {
    println!("Hola");
}
```
```

### Directivas

| Directiva | Significado |
|-----------|-------------|
| `## @file RUTA` | Ruta relativa del archivo virtual (ej. `src/main.rs`, `include/foo.h`). |
| `## @lang ID` | Lenguaje para el editor y highlight (go, rust, c, javascript, json, toml, …). |
| `## @role ROL` | `entry` (punto de entrada del run), `manifest` (go.mod, package.json, Cargo.toml), `module`, `header`, `data`, etc. |

**`mode: multi-file`**: recomendable en el frontmatter; el parser **también** infiere multi-file si el cuerpo contiene al menos un `## @file` (ver `parseExample` en `parsers.js`).

**`entry` en el frontmatter**:

- **Node / JavaScript / TypeScript**: el runner usa `entry`, o `@role entry`, o un único archivo, o `index.js` / `index.ts` por defecto (ver `runNode` en `server.js`).
- **Go**: si existe **`go.mod`**, el servidor ejecuta **`go mod tidy`** y luego **`go run ./...`**; en ese caso **`entry` no se usa** para el comando principal (solo importa el layout del módulo). Sin `go.mod`, el comportamiento por defecto es `go run` sobre **`entry`** o **`main.go`**.
- **Rust**: con `Cargo.toml` el binario se deduce del manifest; sin Cargo, `rustc` sobre `main.rs`.
- **Make / CMake**: **`entry`** es el **ejecutable a lanzar** tras compilar (p. ej. `hello`, `build/hello`).

### C y compilación custom

- `build:` — línea de comando de compilación (gcc, flags).
- `cflags:` — flags extra.
- `libraries:` — bibliotecas enlazadas (ej. `m`, `pthread`).

## Frontmatter: tabla amplia

Claves conocidas por el parser (`KNOWN_METADATA_KEYS` en `constants.js`). No todas se usan en todos los lenguajes.

| Clave | Descripción |
|-------|-------------|
| `language` | **Obligatorio** (`c`, `rust`, `go`, `node`, `typescript`, `docker`, …). |
| `mode` | `multi-file` si hay `@file`. |
| `entry` | Path del entrypoint en multi-file. |
| `example_description` | Texto corto para galería y sidebar. |
| `example_stage` | `minimal`, `intermediate`, `exercise`, `common-error`, `final-solution`, … — afecta badges. |
| `example_tags`, `example_rating`, `example_importance` | Metadatos opcionales para galería futura. |
| `stdin`, `args`, `env`, `timeout_ms` | Entrada y entorno del proceso (según soporte en runner). |
| `build`, `cflags`, `libraries` | Solo C (típicamente). |
| `cargo_features`, `release` | Rust. |
| `go_build_flags` | Go. |
| `node_version`, `package_manager`, `typescript`, `tsconfig` | Node/TS. |
| `docker_image`, `docker_file`, `docker_build_timeout_ms`, `docker_keep`, `docker_compose`, `docker_compose_file`, `docker_compose_service` | Runner Docker / Compose (`language: docker`). |
| `database`, `db_*` | Ver skill database. |
| `make_target`, `make_flags` | Solo `language: make`. |
| `cmake_build_dir`, `cmake_generator`, `cmake_args` | Solo `language: cmake`. |
| `pkg_config` | Paquetes para `pkg-config` (Make y CMake). |
| `exercise`, `exercise_*` | Ver sección Ejercicios abajo. |

### Go: varios paquetes locales (sin Internet)

Un solo `go.mod` con `module ejemplo/import/path` y varias carpetas (`pkg/a`, `pkg/b`, …) con `package` distintos. Los imports usan el prefijo del módulo: `ejemplo/import/path/pkg/a`. **Sin** líneas `require` a módulos externos si quieres que el run no descargue nada (solo `go mod tidy` sobre el `go.mod` mínimo).

Ejemplos de referencia en el material: `material/ch01-go-basics/.../examples/ex08.md`–`ex10.md` (tres paquetes locales cada uno), `ex04`–`ex07` (interfaces / subpaquetes).

## Ejercicios (panel lateral)

Si `exercise: true`, `ExercisePanel` muestra título, pasos y pistas.

```yaml
exercise: true
exercise_title: "Titulo visible"
exercise_instructions: "Paso uno || Paso dos || Paso tres"
exercise_hints: "Pista A || Pista B"
exercise_locked_files: src/main.rs
example_stage: exercise
```

- **Separador**: `||` entre pasos (no depende de saltos de línea en el Markdown final).
- **locked_files**: string con comas: `file1, file2` — el editor marca esos paths como solo lectura.

Claves avanzadas (según `GUIA_LEARN_SYSTEMS.md` y `constants.js`):

| Clave | Uso |
|-------|-----|
| `exercise_solution_example` | Nombre de otro `.md` en `examples/` con la solución completa. |
| `exercise_solution_files` | Lista de paths dentro del mismo ejemplo que se muestran como solución revelable. |
| `exercise_reference_files` | Archivos de referencia opcionales. |
| `exercise_compare_pairs` | Pares para comparar lado a lado (si la UI lo soporta). |

Persistencia en navegador: ver sección **Guardado en el navegador** más arriba (misma clave `learn-systems:exercise:<path>` para todos los ejemplos; el nombre histórico `exercise:` no implica que solo aplique si `exercise: true`).

## API `POST /api/create`

Cuerpo JSON (`type` discrimina):

| `type` | Campos | Efecto |
|--------|--------|--------|
| `chapter` | `name` | Crea `chNN-slug/` bajo `material/`. |
| `section` | `parentPath`, `name` | Crea `secNN-slug/` dentro del capítulo. |
| `topic` | `parentPath`, `name` | Crea `topNN-slug/` + `examples/` + `main.md` inicial. |
| `example` | `parentPath`, `name`, `template` (contenido Markdown), opcional `appendTheoryEmbed` | Escribe `exNN-slug.md` en `examples/` del topic; si `appendTheoryEmbed`, añade `[[exercise:archivo]]` a `main.md` si existe. |

El servidor hace **slugify** del nombre y numera `exNN` automáticamente.

## Sidebar: ejemplo activo

Al abrir un ejemplo, la fila correspondiente en el árbol recibe la clase **`tree-example-active`** (además de `dataset.examplePath`). Si cambias de vista (p. ej. galería del topic), puedes quitar el resaltado desde la lógica de carga en `main.js` (`sidebar.setActiveExample`).

## Preview en la app

Menú contextual en un ejemplo → **Preview**: modal con pestañas por archivo virtual. Resaltado con **highlight.js** (`src/utils/previewHighlight.js`).

## Reglas de estilo didáctico

1. Un solo `.md` por ejemplo (salvo solución en archivo separado referenciado).
2. **Siempre** `example_description` si la galería debe ser útil.
3. Código que **ejecute** sin sorpresas en Linux con las herramientas del README.
4. En multi-file, `entry` coherente con el runner **salvo** Go con `go.mod` (ahí manda `go run ./...`).
5. Para ejercicios, instrucciones **accionables** (verbos claros) y pistas que no regalen la solución completa al primer paso.

## Checklist: nuevo ejemplo desde cero

1. [ ] ¿Va en un topic existente? Si no, crear topic (app o `POST /create`).
2. [ ] Elegir single vs multi-file.
3. [ ] Rellenar frontmatter mínimo: `language`, `example_description`, `example_stage`.
4. [ ] Si es ejercicio: `exercise: true` + campos `exercise_*`.
5. [ ] Si usa DB: skill database + Docker.
6. [ ] **Go** con varios paquetes: un `module` único en `go.mod`, imports con esa ruta; sin `require` externos si quieres cero descargas.
7. [ ] Tras editar el `.md` en el repo: recargar ejemplo y comprobar que el navegador muestra la versión nueva (si tenías guardado antiguo, el `snapshotHash` invalida solo al reabrir).
8. [ ] Probar **Run** y revisar consola.
9. [ ] Opcional: enlazar desde `main.md` con `[[exercise:...]]`.
