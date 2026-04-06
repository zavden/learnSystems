# GUIA LEARN_SYSTEMS

Guia para construir **LearnSystems**, una app local para aprender **C, Rust, Go, Node.js, bases de datos (SQLite/MySQL/PostgreSQL) y Docker** de forma simultanea, inspirada en LearnWeb pero adaptada a lenguajes compilados nativos, runtimes interpretados y servicios externos.

> Esta guia esta escrita para que una IA (Claude Opus 4.6 u otro agente equivalente) pueda iniciar el proyecto desde cero. Asume Linux (Fedora o Debian) como unica plataforma soportada.

---

## 1. Vision general

**LearnSystems** es un editor de codigo local con:

- Editor multi-archivo con CodeMirror
- Panel de teoria por topic (Markdown)
- Compilacion y ejecucion de **C, Rust, Go y Node.js (incluido TypeScript)** en el servidor local
- **Bases de datos integradas** via containers: PostgreSQL, MySQL (long-running compartidos) y SQLite (nativo, sin container)
- **Topic de Docker** con runner propio para construir/ejecutar Dockerfiles y docker-compose
- Consola de salida con streaming en tiempo real
- Sistema de ejercicios con pistas, archivos bloqueados y soluciones
- Galeria de ejemplos navegable
- Favoritos, pendientes y capitulos ocultos
- Soporte de paquetes: Cargo crates, Go modules, npm packages, libs de sistema en C
- Modo Vim configurable con motions para tabs/panels
- Todo el contenido educativo en archivos Markdown sobre disco — sin base de datos para el contenido (las DBs son para que aprenda el usuario, no para guardar contenido)

El usuario crea contenido educativo (teoria + ejercicios + ejemplos) en archivos `.md`, los carga la app, los compila al vuelo y los ejecuta en sandbox local mostrando salida streaming en una consola. Si el ejemplo requiere base de datos, la app prepara automaticamente una DB fresca via container y le inyecta las credenciales como variables de entorno.

### Lenguajes y tecnologias soportadas

| Tecnologia | Runtime | Multi-archivo | Paquetes |
|------------|---------|---------------|----------|
| **C** | `gcc` / `clang` | si, con headers | libs del sistema |
| **Rust** | `rustc` (single) o `cargo` (multi) | si, con `Cargo.toml` | crates.io via Cargo |
| **Go** | `go run` / `go build` | si, con `go.mod` | Go modules |
| **Node.js** | `node` (JS) o `tsx` (TS) | si, con `package.json` | npm/pnpm |
| **SQLite** | libreria nativa | n/a | n/a |
| **PostgreSQL** | container compartido | n/a | n/a |
| **MySQL** | container compartido | n/a | n/a |
| **Docker** | runner propio (`docker build`/`docker run`) | si (Dockerfile + sources) | imagenes de Docker Hub |

### Inspiracion: LearnWeb

LearnWeb (la app de referencia) hace exactamente esto pero para tecnologias web (HTML, CSS, JS, React, Vue, shaders WebGL). El compilado es esbuild en el cliente, el preview es un iframe. Para LearnSystems necesitamos:

- **Mismo modelo de contenido** (carpetas `material/chXX/secXX/topXX/` con `main.md` + `examples/` + `assets/`)
- **Mismo formato de archivos** (Markdown con frontmatter, bloques legacy o virtual files)
- **Mismo sistema de ejercicios** (frontmatter con instrucciones, hints, locked files, solutions)
- **Misma arquitectura general** (Express + frontend Vite + dotfiles para favoritos/pending)
- **Diferente runtime**: en vez de iframe con esbuild, child processes con compiladores nativos + integracion opcional con containers para DBs

---

## 2. Objetivos y no-objetivos

### Objetivos

1. Editor local que soporte C, Rust, Go y Node.js (incluye TypeScript) con highlighting, autocompletado basico y multi-archivo.
2. Compilar y ejecutar codigo en el servidor local con streaming de salida (stdout/stderr).
3. Soportar paquetes externos: `cargo add`, `go get`, `npm install`, librerias del sistema en C.
4. **Integracion con bases de datos**: SQLite nativo + PostgreSQL/MySQL via containers compartidos. La app crea databases fresh por ejecucion, carga schemas pre-definidos y inyecta credenciales como env vars.
5. **Topic de Docker**: runner propio que permite escribir Dockerfiles y `docker-compose.yml`, construirlos y ejecutarlos para aprender los conceptos basicos.
6. Sistema de contenido educativo basado en archivos `.md` que una IA pueda generar facilmente.
7. Sistema de ejercicios completo (instrucciones, hints, archivos bloqueados, soluciones, comparaciones lado a lado).
8. UI con galeria, favoritos, pendientes, sidebar de capitulos, panel de teoria.
9. Modo Vim configurable con motions para cambiar tabs y panels.
10. Funciona en Fedora 39+ y Debian 12+.

### No-objetivos (al menos en V1)

- macOS, Windows, BSD — solo Linux.
- Multi-usuario o despliegue web publico — solo uso local de un usuario.
- Debugger integrado (gdb, lldb, delve, node --inspect) — V2 quizas.
- Tests integrados ejecutables (`cargo test`, `go test`, `npm test`) — V2 quizas.
- Sandboxing fuerte de codigo del usuario (gVisor, Firecracker) — solo el usuario ejecuta su propio codigo. Los containers de DB SI estan aislados.
- Refactorings tipo IDE (LSP, rename, find references) — V2 quizas.
- Orquestacion compleja de containers (Kubernetes, swarm) — solo `docker run` y `docker compose` basicos.

---

## 3. Stack tecnologico recomendado

### Frontend

- **Vite** como bundler/dev server (igual que LearnWeb)
- **JavaScript vanilla con modulos ES** (no React/Vue para mantener simple — el editor es el producto, no el wrapper)
- **CodeMirror 6** para el editor
  - `@codemirror/lang-cpp` para C
  - `@codemirror/lang-rust` para Rust
  - `@codemirror/lang-javascript` para Node.js/TypeScript
  - Para Go: usa `@codemirror/language` con StreamLanguage y `@codemirror/legacy-modes/mode/go`
  - Para Dockerfile/YAML/SQL: legacy modes (`mode/dockerfile`, `mode/yaml`, `mode/sql`)
  - `@replit/codemirror-vim` para Vim mode (con motions custom para tabs/panels)
- **marked** o **markdown-it** para renderizar teoria
- **highlight.js** para los snippets dentro de la teoria

### Backend

- **Node.js 20+** con **Express 4**
- `child_process.spawn` para ejecutar compiladores y containers
- **Server-Sent Events (SSE)** para streaming de stdout/stderr al cliente (mas simple que WebSockets para este caso)
- `fs/promises` para todo el I/O — usa async/await desde el inicio (LearnWeb tiene `fs.readFileSync` que estamos quitando)
- Drivers de DB del lado del servidor SOLO para crear/dropear databases (no para queries del usuario):
  - `pg` para PostgreSQL
  - `mysql2/promise` para MySQL
  - `better-sqlite3` para SQLite

### Toolchains nativas (deben estar instaladas en el sistema)

- **C**: `gcc` (o `clang`). En Fedora `dnf install gcc`. En Debian `apt install build-essential`.
- **Rust**: `rustup` con la toolchain estable. Tambien `cargo`.
- **Go**: `go` 1.22+. En Fedora `dnf install golang`. En Debian `apt install golang-go`.
- **Node.js**: `node` 20+ y `npm`. Para TypeScript: `tsx` global (`npm i -g tsx`) o usalo via npx.
- **Containers**: `podman` (preferido en Fedora, rootless por defecto) o `docker`. Tambien `docker-compose` o `podman-compose`.

La app debe verificar al arrancar que todas las herramientas requeridas existen en `$PATH` y mostrar instrucciones de instalacion si faltan. Las herramientas de containers son opcionales — si no estan, los ejemplos que necesitan DB o Docker se marcan como "requiere container runtime no instalado".

---

## 4. Arquitectura general

```
┌──────────────────────────────────────────┐
│ Frontend (Vite, puerto 5173)             │
│                                          │
│  ┌────────────┐  ┌─────────────────┐    │
│  │ Editor     │  │ Console panel   │    │
│  │ CodeMirror │  │ stdout/stderr   │    │
│  └────────────┘  │ via SSE         │    │
│  ┌────────────┐  └─────────────────┘    │
│  │ Sidebar    │  ┌─────────────────┐    │
│  │ Tree       │  │ Theory viewer   │    │
│  └────────────┘  └─────────────────┘    │
│  ┌────────────┐  ┌─────────────────┐    │
│  │ Gallery    │  │ Favorites/      │    │
│  │            │  │ Pending dialogs │    │
│  └────────────┘  └─────────────────┘    │
└──────────────────────────────────────────┘
                  ↕ HTTP + SSE
┌──────────────────────────────────────────┐
│ Backend (Express, puerto 3000)           │
│                                          │
│  /api/tree              GET              │
│  /api/example           GET/POST/DELETE  │
│  /api/theory            GET/POST         │
│  /api/run               POST (SSE)       │
│  /api/stop              POST             │
│  /api/favorites         GET/POST/DELETE  │
│  /api/pending           GET/POST/DELETE  │
│  /api/hidden            GET/POST/DELETE  │
│  /api/assets/:topic/*   GET              │
│                                          │
│  child_process.spawn(compiler, args)     │
│  → escribe a /tmp/learn-systems/<hash>/  │
│  → cachea target/ por proyecto           │
│  → stream stdout/stderr al cliente       │
└──────────────────────────────────────────┘
                  ↕ disco
┌──────────────────────────────────────────┐
│ material/                                │
│   ch01-c-basics/                         │
│     sec01-syntax/                        │
│       top01-hello/                       │
│         main.md                          │
│         examples/                        │
│           ex01.md                        │
│         assets/                          │
│ .favorites                               │
│ .pending                                 │
│ .hiddens                                 │
└──────────────────────────────────────────┘
```

---

## 5. Estructura de directorios del proyecto

```
learn-systems/
├── package.json
├── vite.config.js
├── server.js                    # Express entry point
├── index.html                   # Shell HTML (igual que LearnWeb)
├── docker-compose.yml           # Containers de DBs (postgres, mysql)
├── .favorites                   # JSON, gitignored opcional
├── .pending                     # JSON, gitignored opcional
├── .hiddens                     # JSON, gitignored opcional
├── vim-shortcuts.yaml           # Config de shortcuts vim opcional
│
├── material/                    # CONTENIDO EDUCATIVO
│   ├── ch01-c-basics/
│   ├── ch02-rust-basics/
│   ├── ch03-go-basics/
│   ├── ch04-nodejs-basics/
│   ├── ch05-databases-sqlite/
│   ├── ch06-databases-postgres/
│   ├── ch07-docker-basics/
│   └── chXX-nombre/
│       └── secXX-nombre/
│           └── topXX-nombre/
│               ├── main.md          # teoria
│               ├── examples/
│               │   ├── ex01.md
│               │   └── ex02.md
│               └── assets/          # ficheros opcionales (datos, txt, json, sql)
│
├── db-templates/                # SCHEMAS REUTILIZABLES PARA DBs
│   ├── postgres/
│   │   ├── employees/
│   │   │   ├── schema.sql
│   │   │   └── seed.sql
│   │   ├── ecommerce/
│   │   ├── blog/
│   │   └── library/
│   ├── mysql/
│   │   └── (mismo)
│   └── sqlite/
│       └── (mismo)
│
├── docker-templates/            # IMAGENES BASE PARA EJERCICIOS DE DOCKER
│   ├── node-alpine/
│   ├── python-slim/
│   └── nginx/
│
├── src/
│   ├── main.js                  # entry frontend, compone componentes
│   │
│   ├── components/
│   │   ├── Editor.js            # CodeMirror multi-archivo
│   │   ├── Console.js           # panel de salida con SSE
│   │   ├── Sidebar.js           # arbol de chapters/sections/topics
│   │   ├── Gallery.js           # cards de ejemplos
│   │   ├── TheoryViewer.js      # render de main.md
│   │   ├── FavoritesDialog.js
│   │   ├── PendingDialog.js
│   │   ├── DatabaseInspector.js # panel para ver tablas/queries de la DB activa
│   │   └── editor/              # mixins/modulos de Editor
│   │       ├── fileOperations.js
│   │       ├── tabsAndPanels.js
│   │       ├── diagnostics.js
│   │       └── ...
│   │
│   ├── utils/
│   │   ├── api.js               # cliente HTTP + EventSource
│   │   ├── markdown.js          # parsing de ejemplos .md
│   │   ├── markdown/
│   │   │   ├── core.js
│   │   │   ├── parsers.js
│   │   │   ├── constants.js
│   │   │   └── ...
│   │   ├── runner.js            # logica del servidor: prepara y ejecuta
│   │   ├── runner/
│   │   │   ├── cRunner.js
│   │   │   ├── rustRunner.js
│   │   │   ├── goRunner.js
│   │   │   ├── nodeRunner.js
│   │   │   ├── dockerRunner.js
│   │   │   ├── cache.js         # hash + temp dirs
│   │   │   └── databaseManager.js  # crear/dropear DBs, cargar schemas
│   │   ├── favoritesStore.js
│   │   ├── pendingStore.js
│   │   ├── hiddenStore.js
│   │   └── materialTree.js
│   │
│   ├── editor/
│   │   ├── vimSupport.js
│   │   ├── vimShortcutConfig.js
│   │   ├── cLanguage.js         # extension de lang-cpp
│   │   ├── rustLanguage.js
│   │   ├── goLanguage.js
│   │   ├── nodeLanguage.js      # JS/TS via lang-javascript
│   │   ├── dockerfileLanguage.js
│   │   └── sqlLanguage.js
│   │
│   └── styles/
│       ├── 01-base.css
│       ├── 02-layout.css
│       ├── 03-editor.css
│       ├── 04-console.css
│       ├── 05-sidebar.css
│       ├── 06-gallery.css
│       ├── 07-theory.css
│       ├── 08-database.css
│       └── ...
│
├── tests/
│   ├── markdown-parsing.test.mjs
│   ├── runner-c.test.mjs
│   ├── runner-rust.test.mjs
│   ├── runner-go.test.mjs
│   ├── runner-node.test.mjs
│   ├── runner-docker.test.mjs
│   ├── database-manager.test.mjs
│   └── ...
│
└── skills/                      # documentacion para IAs (igual que LearnWeb)
    ├── learnsystems-example-authoring/SKILL.md
    ├── learnsystems-theory-authoring/SKILL.md
    ├── learnsystems-database-authoring/SKILL.md
    ├── learnsystems-docker-authoring/SKILL.md
    └── learnsystems-repo-editing/SKILL.md
```

---

## 6. Sistema de contenido educativo

### Jerarquia

```
material/
  chXX-nombre/                  # CHAPTER (capitulo)
    secXX-nombre/                # SECTION (seccion)
      topXX-nombre/              # TOPIC (topic)
        main.md                  # TEORIA
        examples/                # EJEMPLOS EJECUTABLES
          ex01.md
          ex02.md
        assets/                  # RECURSOS opcionales
          datos.txt
          input.json
```

- `chXX`, `secXX`, `topXX` son prefijos numericos que dan el orden de listado.
- El nombre despues del prefijo es slug-case y sirve para mostrar el titulo amigable (la app convierte `top01-hello-world` → "Hello world").
- La app escanea `material/` recursivamente al arrancar y construye un arbol.
- Permite multiples capitulos para organizar el contenido (ej: `ch01-c-basics`, `ch02-rust-basics`, `ch03-go-basics`, `ch04-c-pointers`, etc).

### main.md (teoria)

Markdown estandar con frontmatter opcional:

```markdown
---
topic_title: "Hello World en C"
topic_description: "Tu primer programa en C"
---

# Hello World

C es un lenguaje compilado. Necesitas escribir codigo, compilarlo, y ejecutar el binario.

## Estructura minima

Todo programa en C tiene una funcion `main`...

[[exercise:ex01.md]]

## Compilando

Para compilar usas...
```

**Embeds de ejercicios**: la sintaxis `[[exercise:ex01.md]]` (o `[[exercise:ex01.md-]]` si quieres una variante minimizada) inserta una mini-card del ejercicio dentro de la teoria. Al hacer click se abre el ejercicio en el editor. Esto permite que la teoria intercale explicaciones con ejercicios practicos.

### examples/*.md (ejemplos ejecutables)

Cada archivo `.md` en `examples/` es un programa completo. Hay dos formatos:

1. **Bloques legacy** (single-file)
2. **Virtual files** (multi-file)

---

## 7. Formato de ejemplos: bloques legacy

Para programas de un solo archivo:

```markdown
---
language: c
example_description: "Hola mundo basico"
example_stage: minimal
---

# C

```c
#include <stdio.h>

int main(void) {
    printf("Hola mundo\n");
    return 0;
}
```
```

- El frontmatter declara `language: c` (o `rust` o `go`).
- El bloque `# C` (o `# Rust` / `# Go`) contiene el codigo.
- El parser extrae el primer fenced block del bloque y lo manda al runner.
- Para Rust el bloque seria `# Rust` con codigo `rust`, y se compila como un archivo unico via `rustc` directamente (no Cargo).
- Para Go igual: `# Go` con codigo `go`, ejecutado via `go run` en un archivo unico.

Esto es ideal para ejemplos cortos didacticos sin dependencias.

---

## 8. Formato de ejemplos: virtual files (multi-file)

Para programas con varios archivos o que requieren un manifest:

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

[dependencies]
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
```

## @file src/main.rs
## @lang rust
## @role entry

```rust
use serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, Debug)]
struct Person {
    name: String,
    age: u32,
}

fn main() {
    let p = Person { name: "Ada".into(), age: 36 };
    println!("{}", serde_json::to_string_pretty(&p).unwrap());
}
```
```

### Sintaxis exacta de virtual files

Cada archivo virtual es:
```
## @file PATH
## @lang LANGUAGE
## @role ROLE                  (opcional)

```LANGUAGE
codigo
```
```

- `@file` es la ruta relativa dentro del proyecto temporal (ej: `src/main.rs`, `Cargo.toml`, `include/util.h`).
- `@lang` es el lenguaje del bloque. Tipos validos: `c`, `cpp`, `h`, `rust`, `go`, `toml`, `mod`, `json`, `txt`, `ld` (linker scripts), `mk` (makefiles).
- `@role` clasifica el archivo. Valores validos:
  - `entry` — el archivo principal (debe coincidir con el `entry` del frontmatter)
  - `manifest` — `Cargo.toml`, `go.mod`
  - `module` — modulo/package secundario
  - `header` — header file de C
  - `data` — datos estaticos (json, txt)
  - `script` — scripts auxiliares
  - omitido — el runner infiere

### Ejemplo Go multi-file

```markdown
---
language: go
mode: multi-file
entry: main.go
---

## @file go.mod
## @lang mod
## @role manifest

```mod
module exercise

go 1.22

require github.com/google/uuid v1.6.0
```

## @file main.go
## @lang go
## @role entry

```go
package main

import (
    "fmt"
    "github.com/google/uuid"
)

func main() {
    fmt.Println("ID:", uuid.New())
}
```
```

### Ejemplo C multi-file

```markdown
---
language: c
mode: multi-file
entry: main.c
build: gcc -Wall -O2 main.c utils.c -o program -lm
---

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "utils.h"

int main(void) {
    printf("Resultado: %d\n", suma(2, 3));
    return 0;
}
```

## @file utils.h
## @lang h
## @role header

```c
#ifndef UTILS_H
#define UTILS_H
int suma(int a, int b);
#endif
```

## @file utils.c
## @lang c
## @role module

```c
#include "utils.h"

int suma(int a, int b) {
    return a + b;
}
```
```

Para C, dado que no hay un sistema de build estandar como Cargo o Go modules, el frontmatter acepta `build:` con la linea de compilacion completa. Si no se proporciona, el runner usa un default (`gcc -Wall -O2 *.c -o program`).

---

## 9. Frontmatter completo (referencia)

### Universal

| Clave | Valores | Proposito |
|-------|---------|-----------|
| `language` | `c`, `rust`, `go`, `node`, `typescript`, `docker`, `sql` | OBLIGATORIO. Lenguaje del ejemplo. |
| `mode` | `multi-file` | Solo si hay varios `@file`. Omitir si es bloque legacy. |
| `entry` | path relativo | OBLIGATORIO en multi-file. Archivo a ejecutar. |
| `example_description` | `"texto"` | Descripcion corta para la galeria |
| `example_tags` | `"tag1\|tag2"` | Tags pipe-separated |
| `example_rating` | `1` a `5` | Rating editorial |
| `example_importance` | `trivial`, `useful`, `important`, `critical` | Importancia |
| `example_stage` | `minimal`, `intermediate`, `common-error`, `final-solution`, `exercise` | Stage didactico |
| `stdin` | `"texto literal"` | Stdin que se manda al programa al ejecutar |
| `args` | `"arg1 arg2"` | Argumentos de linea de comando |
| `env` | `"KEY1=val1\|KEY2=val2"` | Variables de entorno extra inyectadas al runner |
| `timeout_ms` | numero | Timeout maximo en ms (default 10000) |

### Especificos por lenguaje

| Clave | Lenguaje | Proposito |
|-------|----------|-----------|
| `build` | C | Linea de compilacion custom para multi-file |
| `cflags` | C | Flags adicionales a anadir al compilador |
| `libraries` | C | Librerias del sistema separadas por `\|` (ej: `m\|pthread\|curl`) |
| `cargo_features` | Rust | Features de Cargo separadas por `,` |
| `release` | Rust/C | `true` para compilacion en release (default false) |
| `go_build_flags` | Go | Flags adicionales para `go build` |
| `node_version` | Node | Hint de version (ej: `20`, `22`). Default = `node` del sistema |
| `package_manager` | Node | `npm` (default) o `pnpm` |
| `typescript` | Node | `true` si el entry es `.ts` (auto-detectado por extension) |
| `tsconfig` | Node | `true` si quieres compilar con `tsc`, false usa `tsx` directo (default false) |
| `docker_image` | Docker | Tag custom para la imagen construida (default = hash) |
| `docker_compose` | Docker | `true` si el ejemplo usa `docker-compose.yml` en vez de Dockerfile |
| `docker_keep` | Docker | `true` para no borrar la imagen tras el run (debug) |

### Bases de datos

| Clave | Valores | Proposito |
|-------|---------|-----------|
| `database` | `sqlite`, `postgres`, `mysql` | Activa la integracion con DB |
| `db_schema` | nombre de template | Carga `db-templates/<db>/<nombre>/schema.sql` |
| `db_seed` | `true` / `false` | Si tambien carga `seed.sql` (default true) |
| `db_persistent` | `true` / `false` | `true` no borra la DB al terminar (debug) |
| `db_init_sql` | path inline | SQL custom adicional a ejecutar despues del schema |

### Ejercicios

| Clave | Obligatorio | Formato |
|-------|-------------|---------|
| `exercise` | si | `true` |
| `exercise_title` | si | `"texto"` |
| `exercise_instructions` | si | `"paso1 \|\| paso2 \|\| paso3"` |
| `exercise_hints` | no | `"pista1 \|\| pista2"` |
| `exercise_locked_files` | no | `archivo1,archivo2` |
| `exercise_solution_example` | no | `solucion.md` (archivo separado en mismo `examples/`) |
| `exercise_compare_pairs` | no | `src/main.rs=>src/solution/MainSolution.rs` |
| `exercise_reference_files` | no | `src/data/input.txt,src/util.h` |
| `exercise_solution_files` | no | `src/solution/MainSolution.rs` |
| `example_stage` | si en ejercicios | `exercise` |

---

## 10. Sistema de ejercicios (detalle)

Es la feature mas importante para aprendizaje activo. Funciona asi:

### Frontmatter del ejercicio

```yaml
---
language: rust
mode: multi-file
entry: src/main.rs
exercise: true
exercise_title: "Implementa una funcion factorial"
exercise_instructions: "Define la funcion factorial con signature fn factorial(n: u64) -> u64 || Maneja el caso base n == 0 || Usa recursion o iteracion || No modifiques main.rs"
exercise_hints: "El caso base es factorial(0) = 1 || Puedes usar (1..=n).product()"
exercise_locked_files: src/main.rs
exercise_solution_files: src/solution/factorial_solution.rs
exercise_reference_files: src/data/test_cases.txt
example_stage: exercise
---
```

### Comportamiento esperado

1. El usuario abre el ejercicio en la galeria.
2. Ve el titulo y las instrucciones (separadas por `||` en pasos).
3. Los archivos en `exercise_locked_files` se muestran en modo read-only (no editables).
4. Las pistas estan ocultas tras un boton "Ver pista" que las revela una a una.
5. Los archivos en `exercise_reference_files` aparecen como tabs disponibles pero "ocultos por defecto" (el usuario decide revelarlos).
6. Los archivos en `exercise_solution_files` aparecen en una pestana especial "Solucion" que el usuario puede mostrar manualmente.
7. `exercise_compare_pairs` permite comparar el archivo actual con la solucion lado a lado (diff visual).
8. El usuario edita el codigo, le da a Run, y la consola muestra el output.
9. La app no valida automaticamente si el ejercicio esta resuelto — eso lo decide el usuario al ver el output esperado en las instrucciones.

### Persistencia del estado del ejercicio

El estado de un ejercicio en progreso (codigo modificado por el usuario) se guarda en una key del localStorage del cliente. NO se sobreescribe el archivo `.md` original. Esto permite resetear al estado inicial cuando se quiera.

---

## 11. Compilacion y ejecucion

### Estrategia general

1. El cliente envia POST a `/api/run` con el ejemplo (o el ID + el codigo modificado).
2. El servidor:
   a. Calcula un hash del contenido (SHA-256 del JSON serializado).
   b. Crea (o reusa) un directorio temporal: `/tmp/learn-systems/<hash>/`.
   c. Escribe los archivos virtuales a disco.
   d. Lanza el compilador apropiado con `child_process.spawn`.
   e. Si la compilacion exitosa, lanza el binario.
   f. Stream de stdout/stderr al cliente via SSE.
3. Los temp dirs se mantienen entre runs para cachear builds (especialmente Rust).
4. Limpieza periodica: borrar temp dirs no usados en > 24h al arrancar el servidor.

### C — runner

```javascript
// Pseudocodigo
async function runC(example, signal) {
    const dir = await prepareTempDir(example);
    const buildCmd = example.frontmatter.build || defaultCBuild(example);
    const compileResult = await spawnAndCollect('sh', ['-c', buildCmd], { cwd: dir, signal });
    if (compileResult.code !== 0) {
        return { phase: 'compile', stderr: compileResult.stderr, code: compileResult.code };
    }
    const program = path.join(dir, 'program');
    const runResult = await spawnAndStream(program, example.frontmatter.args?.split(' ') || [], {
        cwd: dir,
        signal,
        stdin: example.frontmatter.stdin,
        timeout: example.frontmatter.timeout_ms || 10000,
    });
    return runResult;
}

function defaultCBuild(example) {
    const sources = example.virtualFiles
        .filter(f => f.lang === 'c')
        .map(f => f.path)
        .join(' ');
    const libs = (example.frontmatter.libraries || '').split('|').filter(Boolean).map(l => `-l${l}`).join(' ');
    const flags = example.frontmatter.cflags || '-Wall -O2';
    return `gcc ${flags} ${sources} -o program ${libs}`;
}
```

Notas:
- Usa `gcc` por default. Si el usuario tiene clang preferido, podrias soportar `compiler: clang` en frontmatter.
- Headers (`@role header`) no van a la linea de compilacion, solo se escriben a disco.
- Para librerias del sistema (`libraries: m|pthread`), el usuario es responsable de tenerlas instaladas via `dnf`/`apt`.

### Rust — runner

Para single-file (`# Rust` block sin Cargo.toml):
```javascript
async function runRustSingle(example, signal) {
    const dir = await prepareTempDir(example);
    const src = path.join(dir, 'main.rs');
    await fs.writeFile(src, example.code);
    const compile = await spawnAndCollect('rustc', ['-O', src, '-o', 'program'], { cwd: dir, signal });
    // ...
}
```

Para multi-file (con `Cargo.toml`):
```javascript
async function runRustCargo(example, signal) {
    const dir = await prepareTempDir(example);
    await writeVirtualFiles(dir, example.virtualFiles);

    // Reusa target/ del directorio cacheado
    const buildArgs = ['build'];
    if (example.frontmatter.release) buildArgs.push('--release');

    const compile = await spawnAndStream('cargo', buildArgs, {
        cwd: dir,
        env: { ...process.env, CARGO_TERM_COLOR: 'always', CARGO_HOME: '/tmp/learn-systems/.cargo' },
        signal,
    });
    if (compile.code !== 0) return { phase: 'compile', ...compile };

    const binary = path.join(dir, 'target', example.frontmatter.release ? 'release' : 'debug', cargoPackageName(example));
    return spawnAndStream(binary, [], { cwd: dir, signal, stdin: example.frontmatter.stdin });
}
```

Notas Rust:
- **Comparte `CARGO_HOME`** (`/tmp/learn-systems/.cargo`) entre todos los ejemplos para que las dependencias se descarguen una sola vez.
- **Mantener `target/`** dentro del temp dir del ejemplo (no compartido) — esto cachea el build incremental por ejemplo.
- Primer build de un ejemplo nuevo con dependencias puede tardar 30-60s. Stream el output del cargo en vivo asi el usuario ve el progreso.
- Despues del primer build, runs incrementales son < 1s.

### Go — runner

```javascript
async function runGo(example, signal) {
    const dir = await prepareTempDir(example);
    await writeVirtualFiles(dir, example.virtualFiles);

    if (hasGoMod(example)) {
        // Multi-file con go.mod
        await spawnAndCollect('go', ['mod', 'tidy'], {
            cwd: dir,
            env: { ...process.env, GOMODCACHE: '/tmp/learn-systems/.gomod' },
            signal,
        });
        return spawnAndStream('go', ['run', './...'], { cwd: dir, signal, stdin: example.frontmatter.stdin });
    } else {
        // Single-file
        return spawnAndStream('go', ['run', 'main.go'], { cwd: dir, signal, stdin: example.frontmatter.stdin });
    }
}
```

Notas Go:
- **Comparte `GOMODCACHE`** entre ejemplos para cachear dependencias.
- `go run` es rapidisimo, no necesitas un build separado para mostrar output.
- Si el usuario quiere multiple goroutines/largos, usa `go build` + ejecuta el binario para evitar overhead de compilacion en cada run.

### Node.js — runner

```javascript
async function runNode(example, signal) {
    const dir = await prepareTempDir(example);
    await writeVirtualFiles(dir, example.virtualFiles);

    const isTypeScript = example.frontmatter.typescript === true
        || example.frontmatter.entry?.endsWith('.ts');
    const hasPackageJson = example.virtualFiles.some(f => f.path === 'package.json');

    if (hasPackageJson) {
        // Multi-file con dependencias
        const pm = example.frontmatter.package_manager || 'npm';
        const installCmd = pm === 'pnpm' ? 'pnpm' : 'npm';
        const installArgs = pm === 'pnpm' ? ['install'] : ['install', '--prefer-offline'];

        await spawnAndStream(installCmd, installArgs, {
            cwd: dir,
            env: {
                ...process.env,
                npm_config_cache: '/tmp/learn-systems/.npm-cache',
                npm_config_audit: 'false',
                npm_config_fund: 'false',
                npm_config_progress: 'false',
            },
            signal,
        });
    }

    const entry = example.frontmatter.entry || (isTypeScript ? 'index.ts' : 'index.js');
    const runner = isTypeScript ? 'tsx' : 'node';
    const runnerCmd = isTypeScript
        ? ['npx', '--yes', 'tsx', entry]   // tsx via npx si no esta global
        : ['node', entry];

    return spawnAndStream(runnerCmd[0], runnerCmd.slice(1), {
        cwd: dir,
        signal,
        stdin: example.frontmatter.stdin,
        env: { ...process.env, ...parseEnvVars(example.frontmatter.env) },
        timeout: example.frontmatter.timeout_ms || 10000,
    });
}
```

Notas Node:
- **Single file sin package.json**: ejecuta directamente `node script.js`. No hace `npm install`.
- **Multi-file con package.json**: hace `npm install --prefer-offline` antes de ejecutar. La cache compartida (`/tmp/learn-systems/.npm-cache`) hace que la segunda vez sea instantanea.
- **TypeScript**: usa `tsx` (no compila, ejecuta directamente). Si el usuario quiere compilacion completa con `tsc`, soporta `tsconfig: true` en frontmatter.
- **pnpm**: si el usuario prefiere pnpm (mas rapido, content-addressable store), pasa `package_manager: pnpm`. Requiere pnpm instalado.
- **Sin sandbox de Node**: el codigo del usuario tiene acceso a todo el sistema de archivos y red. Para uso personal local es aceptable. Si quieres aislamiento, ejecuta dentro de un container ligero (alpine + node).

### Docker — runner

```javascript
async function runDocker(example, signal) {
    const dir = await prepareTempDir(example);
    await writeVirtualFiles(dir, example.virtualFiles);
    const tag = example.frontmatter.docker_image || `learn-systems-${hashExample(example).slice(0, 12)}`;
    const containerEngine = await detectContainerEngine(); // 'podman' o 'docker'

    if (example.frontmatter.docker_compose) {
        // docker compose up --abort-on-container-exit
        return spawnAndStream(containerEngine, [
            'compose', 'up',
            '--abort-on-container-exit',
            '--build',
        ], { cwd: dir, signal, timeout: example.frontmatter.timeout_ms || 60000 });
    }

    // Build
    const buildResult = await spawnAndStream(containerEngine, [
        'build',
        '-t', tag,
        '-f', 'Dockerfile',
        '.',
    ], { cwd: dir, signal });
    if (buildResult.code !== 0) return { phase: 'build', ...buildResult };

    // Run
    const runResult = await spawnAndStream(containerEngine, [
        'run', '--rm',
        '--network', 'learn-systems-net',
        tag,
    ], { cwd: dir, signal, stdin: example.frontmatter.stdin });

    // Cleanup imagen si no es persistente
    if (!example.frontmatter.docker_keep) {
        spawnAndCollect(containerEngine, ['rmi', tag]).catch(() => {});
    }
    return runResult;
}
```

Notas Docker:
- **Detecta engine al arrancar**: prefiere `podman` si esta instalado (rootless por defecto en Fedora), fallback a `docker`.
- **Network aislada**: crea `learn-systems-net` al arrancar el server (`docker network create`) y todos los containers de ejercicios la usan. Asi pueden comunicarse entre si pero no acceden a la red del host directamente.
- **Build context = temp dir del ejemplo**: el `COPY` del Dockerfile copia los archivos virtuales como si fueran un proyecto real.
- **Cleanup automatico**: borra imagenes despues del run salvo `docker_keep: true`.

### Streaming via SSE

```javascript
// server.js
app.post('/api/run', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    const controller = new AbortController();
    req.on('close', () => controller.abort());

    try {
        send('start', { phase: 'compile' });
        const runner = pickRunner(req.body.language);
        await runner.run(req.body, {
            signal: controller.signal,
            onStdout: (chunk) => send('stdout', { text: chunk }),
            onStderr: (chunk) => send('stderr', { text: chunk }),
            onPhase: (phase) => send('phase', { phase }),
        });
        send('done', { code: 0 });
    } catch (err) {
        send('error', { message: err.message });
    } finally {
        res.end();
    }
});
```

```javascript
// frontend (api.js)
export function runExample(example, callbacks) {
    const url = '/api/run';
    return new Promise((resolve, reject) => {
        // SSE no soporta POST nativo en EventSource. Opciones:
        // 1. Usar fetch con readable stream y parsear SSE manualmente
        // 2. Usar POST para iniciar, recibir un job ID, abrir EventSource a /api/run/:id

        // Opcion 1 (mas simple):
        fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(example),
        }).then(response => {
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
            function pump() {
                return reader.read().then(({ done, value }) => {
                    if (done) { resolve(); return; }
                    buffer += decoder.decode(value, { stream: true });
                    let lines = buffer.split('\n\n');
                    buffer = lines.pop();
                    for (const block of lines) {
                        const event = parseEventBlock(block);
                        if (event.type === 'stdout') callbacks.onStdout(event.data.text);
                        else if (event.type === 'stderr') callbacks.onStderr(event.data.text);
                        else if (event.type === 'done') callbacks.onDone(event.data.code);
                        else if (event.type === 'error') callbacks.onError(event.data.message);
                    }
                    return pump();
                });
            }
            return pump();
        }).catch(reject);
    });
}
```

### Stop / cancelacion

- Boton "Stop" en la consola.
- POST `/api/stop` con el run ID, o cierra el EventSource para que el server reciba `req.on('close')` y mate el child process via `controller.abort()`.

### Timeouts

- Default: 10 segundos de ejecucion.
- Configurable por ejemplo via `timeout_ms`.
- Al expirar, mata el proceso con SIGTERM, espera 1s, luego SIGKILL.

### Limites de recursos (opcional pero recomendado)

Usa `systemd-run --user --scope -p MemoryMax=512M -p CPUQuota=50%` o `prlimit` o `ulimit` para limitar memoria/CPU. Esto previene loops infinitos malloc-bombs etc. Para uso personal puedes empezar sin esto y anadirlo despues.

---

## 12. Sistema de paquetes

### Rust (Cargo)

- El usuario edita `Cargo.toml` directamente como otro archivo del ejemplo.
- Al ejecutar, `cargo build` resuelve y descarga dependencias automaticamente.
- Boton opcional "cargo add" en el editor: abre un dialog que pide nombre del crate y la version, y modifica el `Cargo.toml`.
- `CARGO_HOME` compartido = primer crate descargado se cachea para siempre.

### Go (Go modules)

- El usuario edita `go.mod` directamente.
- Al ejecutar, `go mod tidy` antes de `go run` para resolver imports.
- Boton opcional "go get" similar al de Rust.
- `GOMODCACHE` compartido.

### Node.js (npm o pnpm)

- El usuario edita `package.json` directamente como otro archivo del ejemplo.
- Al ejecutar, `npm install --prefer-offline` (o `pnpm install`) resuelve dependencias.
- **Cache compartida**: `npm_config_cache=/tmp/learn-systems/.npm-cache`. Esto hace que paquetes ya descargados no se vuelvan a bajar.
- **pnpm es ~3-5x mas rapido** y usa menos disco (content-addressable). Si esta disponible, recomiendalo en la UI.
- Boton opcional "npm install" en el editor que abre dialog para anadir paquetes y los anade al `package.json`.

### Docker (imagenes de Docker Hub / Quay)

- Las imagenes base se especifican en el `FROM` del Dockerfile (`FROM node:20-alpine`).
- Docker/Podman las descarga automaticamente la primera vez.
- Para no depender de internet en cada build, **pre-pull** las imagenes mas comunes al arrancar el server (alpine, node, python, nginx, postgres, mysql).
- Carpeta `docker-templates/` con Dockerfiles base reutilizables que el usuario puede importar a sus ejemplos.

### C (sistema)

- C no tiene gestor de paquetes propio. Las librerias van por `gcc -lFOO`.
- En el frontmatter `libraries: m|pthread|curl` se traduce a `-lm -lpthread -lcurl`.
- El usuario es responsable de instalar las libs en el sistema:
  - Fedora: `dnf install libcurl-devel`
  - Debian: `apt install libcurl4-openssl-dev`
- En la app, muestra un boton "Como instalar libcurl?" que abre un dialogo con instrucciones para Fedora y Debian.
- Para librerias mas complejas (con headers en paths no estandar), soporta `cflags: -I/usr/include/foo` en el frontmatter.

---

## 13. Editor — features

### CodeMirror 6 setup

- Tabs por archivo (cada virtual file es una tab).
- Panels: posibilidad de mostrar 2 o 3 archivos lado a lado (configurable).
- Highlighting:
  - C → `@codemirror/lang-cpp`
  - Rust → `@codemirror/lang-rust`
  - Go → custom o legacy stream parser
- Autocompletado basico (palabras del archivo + keywords del lenguaje).
- Search/replace (`@codemirror/search`).
- One Dark theme por default.

### Diagnostics (errores del compilador)

- Despues de cada run fallido, parsea stdout/stderr del compilador y extrae:
  - Path del archivo con error
  - Linea y columna
  - Mensaje
- Marca esas lineas en el editor con un gutter rojo y un underline.
- Click en el gutter muestra el mensaje completo.
- Parsers:
  - **gcc**: `file.c:LINE:COL: error: MSG` o `error[code]: MSG`
  - **rustc**: formato JSON con `--error-format=json` o el formato legible normal
  - **go**: `file.go:LINE:COL: MSG`

### File operations

- Crear archivo nuevo dentro del proyecto del ejemplo (modifica el `.md` al guardar).
- Renombrar.
- Borrar.
- Cambiar `@role` y `@lang` via dialog.
- Cambiar `entry` desde un dropdown.

### Vim mode

- `@replit/codemirror-vim` integrado.
- Toggle on/off persistente (`.vim_default` dotfile).
- Shortcuts custom configurables en `vim-shortcuts.yaml` (igual que LearnWeb):
  ```yaml
  shortcuts:
    - keys: "<leader>r"
      mode: normal
      action: run
    - keys: "<leader>s"
      mode: normal
      action: save
  ```
- Acciones internas (`run`, `save`, `format`, `next-tab`, `prev-tab`, `toggle-console`, etc) que se mapean a las funciones del editor.

---

## 14. Console panel

- Panel en la mitad inferior de la pantalla (o lateral, configurable).
- Muestra `stdout` en blanco, `stderr` en rojo claro, mensajes del sistema (compilando, exit code) en gris.
- Auto-scroll al final mientras hay output activo, pausa si el usuario scrollea hacia arriba.
- Boton de clear.
- Boton de stop (cancela el run actual).
- Soporte basico de ANSI color codes (cargo y rustc emiten codigos de color que deberian mantenerse).
- Input field opcional para mandar stdin interactivamente despues del run inicial.

---

## 15. Galeria

- Muestra cards de los ejemplos del topic actual.
- Cada card:
  - Titulo (del filename o `example_description`)
  - Stage badge (minimal/intermediate/exercise/etc) con color diferente por stage
  - Tags
  - Rating (estrellas)
  - Importance badge si esta presente
- Sort: pending primero (badge ambar), luego por stage (minimal antes que intermediate antes que exercise), luego alfabetico.
- Hover: muestra una preview del codigo (primeros 10 lineas).
- Click: abre el ejemplo en el editor.
- Filtros: por stage, por tag, por importance.

---

## 16. Favoritos y Pending

Sistemas paralelos identicos en arquitectura:

### Favoritos

- Boton estrella en el editor toolbar y en cada card de la galeria.
- Click para anadir/quitar.
- Almacenado en `.favorites` (JSON: `{ "items": ["material/ch01/sec01/top01/examples/ex01.md"] }`).
- API: `GET/POST/DELETE /api/favorites`.
- Boton en sidebar "Favoritos" abre un dialogo que muestra todos los favoritos en una grid.

### Pending

- Boton reloj (similar a Favoritos pero distinto color, ambar).
- Almacenado en `.pending` (mismo formato JSON).
- API: `GET/POST/DELETE /api/pending`.
- Boton en sidebar "Pending" abre dialogo similar.
- **Comportamiento al iniciar la app**: si no hay topic seleccionado y hay items pending, automaticamente muestra los pending en la galeria al cargar (asi el usuario ve "que tengo que hacer hoy").

---

## 17. Sidebar

- Tree de chapters → sections → topics.
- Click en un topic carga su `main.md` (theory) en el panel central y los `examples/` en la galeria.
- Capitulos pueden ser ocultados (right-click → hide). Los hidden van a `.hiddens`.
- Boton para mostrar todos los hidden (toggle).
- Iconos por lenguaje: ch icon en C, R en Rust, Go gopher en Go (basados en el primer caracter del nombre del chapter o del frontmatter del topic).

---

## 18. Theory viewer

- Renderiza `main.md` con `marked` o `markdown-it`.
- `highlight.js` para los snippets dentro.
- Soporta `[[exercise:ex01.md]]` que se renderiza como una mini-card clickeable.
- Tambien soporta `[[exercise:ex01.md-]]` (variante minimizada — solo titulo + boton).
- Click en una embed: abre el ejercicio en el editor.

---

## 19. Backend (server.js)

### Endpoints

| Endpoint | Metodo | Proposito |
|----------|--------|-----------|
| `/api/tree` | GET | Devuelve el arbol completo de material/ |
| `/api/example` | GET `?path=...` | Lee y parsea un ejemplo |
| `/api/example` | POST | Guarda un ejemplo (sobreescribe el .md) |
| `/api/example` | DELETE | Borra un ejemplo |
| `/api/theory` | GET `?topic=...` | Lee main.md |
| `/api/theory` | POST | Guarda main.md |
| `/api/run` | POST | Compila y ejecuta, stream SSE |
| `/api/stop` | POST | Cancela un run en progreso |
| `/api/favorites` | GET | Lista favoritos |
| `/api/favorites` | POST `{path}` | Anade favorito |
| `/api/favorites` | DELETE `{path}` | Quita favorito |
| `/api/pending` | GET/POST/DELETE | Idem para pending |
| `/api/hidden` | GET/POST/DELETE | Idem para hidden chapters |
| `/api/assets/:topic/*` | GET | Sirve assets del topic |
| `/api/health` | GET | Verifica que gcc/cargo/go estan en PATH |

### Verificacion al arrancar

```javascript
async function checkToolchains() {
    const tools = [
        { name: 'gcc', cmd: 'gcc --version' },
        { name: 'cargo', cmd: 'cargo --version' },
        { name: 'rustc', cmd: 'rustc --version' },
        { name: 'go', cmd: 'go version' },
    ];
    const results = await Promise.all(tools.map(async t => {
        try {
            const { stdout } = await execAsync(t.cmd);
            return { name: t.name, ok: true, version: stdout.trim() };
        } catch {
            return { name: t.name, ok: false };
        }
    }));
    const missing = results.filter(r => !r.ok);
    if (missing.length > 0) {
        console.warn('[learn-systems] Toolchains faltantes:');
        missing.forEach(m => console.warn(`  - ${m.name}`));
        console.warn('Instala con: dnf install gcc rust cargo golang  (Fedora)');
        console.warn('             apt install gcc rustc cargo golang  (Debian)');
    }
    return results;
}
```

El frontend llama `/api/health` al arrancar y muestra un banner amarillo si falta alguna toolchain.

---

## 20. Frontend (src/main.js wiring)

Sigue el patron de LearnWeb:

```javascript
import { Editor } from './components/Editor.js';
import { Console } from './components/Console.js';
import { Sidebar } from './components/Sidebar.js';
import { Gallery } from './components/Gallery.js';
import { TheoryViewer } from './components/TheoryViewer.js';
import { FavoritesDialog } from './components/FavoritesDialog.js';
import { PendingDialog } from './components/PendingDialog.js';
import * as api from './utils/api.js';

class App {
    constructor() {
        this.currentTopicPath = null;
        this.currentExample = null;
        this.favoritePaths = new Set();
        this.pendingPaths = new Set();

        this.editor = new Editor({
            onRun: () => this._runCurrentExample(),
            onSave: () => this._saveCurrentExample(),
            onToggleFavorite: () => this._toggleFavorite(),
            onTogglePending: () => this._togglePending(),
        });

        this.console = new Console();
        this.sidebar = new Sidebar({ onTopicSelect: (path) => this._loadTopic(path) });
        this.gallery = new Gallery({ onExampleSelect: (path) => this._loadExample(path) });
        this.theory = new TheoryViewer({ onExerciseEmbedClick: (path) => this._loadExample(path) });
        this.favoritesDialog = new FavoritesDialog({ onExampleSelect: (path) => this._loadExample(path) });
        this.pendingDialog = new PendingDialog({ onExampleSelect: (path) => this._loadExample(path) });
    }

    async bootstrap() {
        await this._checkHealth();
        await this._loadTree();
        await this._loadFavorites();
        await this._loadPending();
        this._restoreSession();
        this._showPendingOnStartup();
    }

    async _runCurrentExample() {
        this.console.clear();
        this.console.setRunning(true);
        try {
            await api.runExample(this.editor.getCurrentExample(), {
                onStdout: (text) => this.console.appendStdout(text),
                onStderr: (text) => this.console.appendStderr(text),
                onPhase: (phase) => this.console.setPhase(phase),
                onDone: (code) => {
                    this.console.appendSystem(`Process exited with code ${code}`);
                    this.console.setRunning(false);
                },
                onError: (msg) => {
                    this.console.appendError(msg);
                    this.console.setRunning(false);
                },
            });
        } catch (err) {
            this.console.appendError(err.message);
            this.console.setRunning(false);
        }
    }

    // ... resto de metodos similares al main.js de LearnWeb
}

new App().bootstrap();
```

---

## 21. Setup en Linux

### Requisitos del sistema

#### Fedora 39+

```bash
# Toolchains principales
sudo dnf install -y \
    nodejs npm \
    gcc make \
    rust cargo \
    golang \
    sqlite sqlite-devel \
    git

# Containers (rootless por defecto en Fedora)
sudo dnf install -y \
    podman \
    podman-compose

# tsx para ejecutar TypeScript sin compilacion
sudo npm install -g tsx

# Opcional: pnpm (mas rapido que npm)
sudo npm install -g pnpm
```

Para librerias C comunes (opcional):
```bash
sudo dnf install -y \
    glibc-devel \
    libcurl-devel \
    openssl-devel \
    libpq-devel \
    mysql-devel
```

#### Debian 12+

```bash
# Toolchains principales
sudo apt update
sudo apt install -y \
    nodejs npm \
    build-essential \
    rustc cargo \
    golang-go \
    sqlite3 libsqlite3-dev \
    git

# Containers (Debian: usa Docker oficial, mas estable que el de los repos)
# https://docs.docker.com/engine/install/debian/
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER     # logout/login despues
sudo apt install -y docker-compose-plugin

# Alternativa: podman (mas simple, rootless)
# sudo apt install -y podman podman-compose

# tsx global
sudo npm install -g tsx

# Opcional pnpm
sudo npm install -g pnpm
```

> Nota Rust en Debian: la version de los repos puede ser antigua. Si necesitas Rust reciente:
> ```bash
> curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
> source $HOME/.cargo/env
> ```

> Nota Node en Debian: si la version del repo es antigua (<20), usa NodeSource:
> ```bash
> curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
> sudo apt install -y nodejs
> ```

Para librerias C comunes (opcional):
```bash
sudo apt install -y \
    libc6-dev \
    libcurl4-openssl-dev \
    libssl-dev \
    libpq-dev \
    libmysqlclient-dev
```

### Instalacion del proyecto

```bash
git clone <repo-url> learn-systems
cd learn-systems
npm install
docker compose up -d postgres mysql    # o: podman compose up -d
npm run dev
```

`npm run dev` lanza Vite en `localhost:5173` y Express en `localhost:3000` (con `concurrently`). Los containers de DB quedan corriendo en background hasta que hagas `docker compose down`.

### Vite proxy

```javascript
// vite.config.js
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
};
```

### Variables de entorno opcionales

```bash
LEARN_SYSTEMS_TMP=/tmp/learn-systems       # base para temp dirs
LEARN_SYSTEMS_TIMEOUT=10000                 # timeout default en ms
LEARN_SYSTEMS_PORT=3000                     # puerto del backend
LEARN_SYSTEMS_CONTAINER_ENGINE=podman       # podman | docker (auto-detect si no se setea)
LEARN_SYSTEMS_PG_PORT=5433                  # puerto de postgres
LEARN_SYSTEMS_MYSQL_PORT=3307               # puerto de mysql
LEARN_SYSTEMS_NPM_CACHE=/tmp/learn-systems/.npm-cache
```

---

## 22. Roadmap de implementacion

Hazlo en este orden para tener algo funcional cuanto antes:

### Fase 1: MVP minimo (Go single-file)

1. Setup del proyecto: `package.json`, `vite.config.js`, `index.html`, `server.js` minimo
2. Parser de Markdown con frontmatter (`src/utils/markdown.js`) — solo bloques legacy con `# Go`
3. Runner de Go single-file (`spawn('go', ['run', 'main.go'])`)
4. Endpoint `/api/run` con SSE
5. Editor minimo con CodeMirror y un solo archivo
6. Panel de consola con streaming
7. Boton "Run" que conecta editor + run + console
8. Un solo ejemplo hardcoded para probar todo el pipeline

**Validacion**: pulsar Run y ver "Hello world" en la consola.

### Fase 2: Multi-archivo Go

9. Parser de virtual files (`## @file`, `## @lang`, `## @role`)
10. Tabs en el editor (un tab por virtual file)
11. Runner de Go multi-file (con `go.mod` y `go mod tidy`)
12. Cache de `GOMODCACHE` en `/tmp/learn-systems/.gomod`

### Fase 3: Rust

13. Runner de Rust single-file (`rustc`)
14. Runner de Rust multi-file con Cargo
15. Cache de `CARGO_HOME` y `target/`

### Fase 4: C

16. Runner de C single-file
17. Runner de C multi-file con `build:` custom y `libraries:`
18. Soporte de headers (`@role header`)

### Fase 5: Node.js

19. Runner de Node single-file (`node script.js`)
20. Runner de Node multi-file con `package.json` + `npm install`
21. Cache npm compartida en `/tmp/learn-systems/.npm-cache`
22. Soporte de TypeScript via `tsx`

### Fase 6: Contenido y galeria

23. Estructura de `material/` y `materialTree.js`
24. Sidebar con tree
25. Gallery con cards
26. Theory viewer con `marked`
27. Crea contenido inicial: 5-10 ejemplos de cada lenguaje (C, Rust, Go, Node)

### Fase 7: Ejercicios

28. Frontmatter de ejercicios
29. Panel de instrucciones + hints
30. Locked files (read-only en CodeMirror)
31. Solution files (tab oculto revelable)
32. Compare pairs (diff lado a lado opcional, puedes empezar con un toggle simple)

### Fase 8: Persistencia

33. Favoritos (`.favorites` + UI)
34. Pending (`.pending` + UI + show on startup)
35. Hidden chapters (`.hiddens`)
36. Session restore (ultimo topic abierto, posicion del cursor)

### Fase 9: Editor avanzado y Vim

37. Diagnostics (parsing de errores del compilador → marcas en el editor)
38. Vim mode con `@replit/codemirror-vim`
39. Vim motions para tabs (`gt`/`gT`/`<leader>1..9`) y panels (`<C-w>h/j/k/l`)
40. Configuracion de shortcuts via `vim-shortcuts.yaml`
41. Auto-completado basico

### Fase 10: Bases de datos

42. `docker-compose.yml` con postgres + mysql, puertos no estandar (5433, 3307)
43. `databaseManager.js`: detectar engine, crear DB con hash, cargar schema/seed
44. Frontmatter `database`, `db_schema`, `db_seed` integrado en runners
45. Inyeccion de env vars `DB_HOST/PORT/USER/PASS/NAME/URL`
46. Templates iniciales en `db-templates/` (employees, ecommerce, blog)
47. Cleanup batch al arrancar el server
48. Panel `DatabaseInspector` opcional para ver tablas/queries

### Fase 11: Docker como topic

49. `dockerRunner.js` con detect engine (podman/docker)
50. Network aislada `learn-systems-net`
51. Soporte de Dockerfile y `docker-compose.yml`
52. Pre-pull de imagenes comunes al arrancar
53. Cleanup de imagenes despues de cada run
54. Templates en `docker-templates/`

### Fase 12: Polish

55. Embeds de ejercicios en theory (`[[exercise:...]]`)
56. Stage badges con colores por stage
57. Filtros en galeria
58. Panels lado a lado (mostrar 2 archivos a la vez)
59. ANSI colors en consola
60. Boton de stop/cancelar
61. Pre-pull de imagenes Docker al arrancar (opcional)

### Fase 13: Calidad

62. Tests con `node --test` para parser, runners, frontmatter, db manager
63. Health check de toolchains + container engine al arrancar
64. Error messages amigables (ej: "Cargo no esta instalado, ejecuta `dnf install cargo`")
65. Documentacion en `FOR_AI.md`, `AGENTS.md`, `skills/` para que otras IAs puedan generar contenido

---

## 23. Tests recomendados

Usa `node --test` (sin frameworks externos):

```javascript
// tests/markdown-parsing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert';
import { parseExample } from '../src/utils/markdown.js';

test('parses single-file Go example', () => {
    const md = `---
language: go
---

# Go

\`\`\`go
package main
func main() { println("hi") }
\`\`\`
`;
    const result = parseExample(md);
    assert.strictEqual(result.frontmatter.language, 'go');
    assert.strictEqual(result.virtualFiles.length, 1);
    assert.match(result.virtualFiles[0].code, /println\("hi"\)/);
});
```

Tests prioritarios:
- Parser de bloques legacy (los 3 lenguajes)
- Parser de virtual files
- Frontmatter validation (campos obligatorios por language/mode)
- Cada runner con un programa "hello world" (requiere las toolchains instaladas en el entorno de tests, por lo que estos son tests de integracion, no unitarios — marcalos con un skip si las herramientas no estan)
- Cache de temp dirs (mismo input → mismo hash → reusa dir)
- Parser de errores del compilador (gcc/rustc/go)

---

## 24. Convenciones para el codigo del proyecto

Sigue las mismas que LearnWeb:

- **Modules ES** (`type: module` en package.json), no CommonJS.
- **No frameworks de UI** en el frontend. Vanilla JS + CodeMirror.
- **Facades + modulos**: `src/utils/markdown.js` reexporta de `src/utils/markdown/*.js`. Igual para `runner.js`, `compiler.js`, etc.
- **Editor mixins**: si Editor.js crece mucho, separa metodos en mixins en `src/components/editor/*.js` y aplica con `Object.assign(Editor.prototype, ...)`.
- **CSS modular**: archivos numerados `01-base.css`, `02-layout.css`, etc.
- **No mezclar contenido y codigo**: `material/` es source content, no toca codigo de la app.
- **Async I/O en el servidor**: usa `fs/promises`, NUNCA `fs.readFileSync` desde el inicio. (LearnWeb tiene este problema y lo estamos arreglando — empieza limpio).
- **Validaciones en system boundaries**: valida frontmatter al parsear, valida path traversal en los endpoints (ej: `material/../../etc/passwd`), pero no anades validaciones defensivas dentro de la logica interna.
- **Sin TypeScript inicialmente**. JSDoc opcional para tipos en funciones publicas.

---

## 25. Anti-patrones a evitar

1. **No uses Docker para el sandboxing en V1.** Es demasiado lento y complica el desarrollo. Para uso personal, child_process directo es suficiente.
2. **No bloquees la UI durante la compilacion.** Todo via streaming SSE. La consola debe mostrar output en vivo, no esperar a que termine.
3. **No re-bundlees Rust target/ entre ejemplos distintos.** Cada ejemplo tiene su propio target/ porque Cargo no soporta target/ compartido entre proyectos sin trucos. Lo que SI compartes es `CARGO_HOME` (las dependencias descargadas).
4. **No intentes parsear los archivos `.md` con regex sucios.** Usa un parser real con un state machine. Bloques fenced (```) tienen casos limite.
5. **No mezcles teoria con ejemplos.** `main.md` es teoria pura. Los `.md` en `examples/` son codigo. Son archivos distintos con frontmatter distintos.
6. **No olvides el sistema de pending desde el inicio.** Es facil anadirlo al final pero entonces tienes que duplicar el sistema de favoritos. Hazlos en paralelo.
7. **No hardcodes paths absolutos.** Todo relativo a la raiz del repo. Usa `path.join(import.meta.dirname, ...)`.
8. **No expongas el servidor a la red.** Bind a `127.0.0.1` solo. Sin auth = solo localhost.
9. **No olvides el `req.on('close')`** en el endpoint de run para matar procesos zombies si el cliente desconecta.
10. **No anades features que no necesitas.** Mantenlo minimo y solido. Refactoriza solo cuando duela.

---

## 26. Recursos utiles

### Documentacion oficial

- **CodeMirror 6**: https://codemirror.net/docs/
- **Express**: https://expressjs.com/
- **Vite**: https://vitejs.dev/
- **node:test**: https://nodejs.org/api/test.html
- **node:fs/promises**: https://nodejs.org/api/fs.html#promises-api
- **node:child_process**: https://nodejs.org/api/child_process.html
- **Server-Sent Events (MDN)**: https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events

### Toolchains

- **Rust**: https://www.rust-lang.org/learn/get-started
- **Go**: https://go.dev/learn/
- **gcc**: https://gcc.gnu.org/onlinedocs/

### Paquetes Node sugeridos

```json
{
  "dependencies": {
    "@codemirror/autocomplete": "^6.15.0",
    "@codemirror/commands": "^6.3.3",
    "@codemirror/lang-cpp": "^6.0.2",
    "@codemirror/lang-rust": "^6.0.1",
    "@codemirror/language": "^6.10.1",
    "@codemirror/legacy-modes": "^6.4.0",
    "@codemirror/search": "^6.5.6",
    "@codemirror/state": "^6.4.1",
    "@codemirror/theme-one-dark": "^6.1.2",
    "@codemirror/view": "^6.26.0",
    "@replit/codemirror-vim": "^6.3.0",
    "codemirror": "^6.0.1",
    "cors": "^2.8.5",
    "express": "^4.18.2",
    "highlight.js": "^11.11.1",
    "marked": "^12.0.0"
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "vite": "^5.4.0"
  }
}
```

---

## 27. Resumen ejecutivo (TL;DR)

**Que construir**: app local con frontend Vite + backend Express que compila y ejecuta **C/Rust/Go/Node.js** via child_process, conecta a **bases de datos (SQLite/Postgres/MySQL)** via containers compartidos, y permite escribir/ejecutar **Dockerfiles** para aprender Docker basico.

**Por que**: aprender los cuatro lenguajes simultaneamente con ejercicios estructurados, mas familiarizarse con bases de datos relacionales y conceptos de containers.

**Modelo de contenido**: archivos `.md` en `material/chXX/secXX/topXX/{main.md, examples/, assets/}` con frontmatter y bloques de codigo (legacy o virtual files con `## @file`).

**Runners**: 5 modulos (cRunner, rustRunner, goRunner, nodeRunner, dockerRunner) que escriben temp dirs, ejecutan compiladores/runtimes con `child_process.spawn`, stream stdout/stderr al cliente via SSE.

**Cache**: `CARGO_HOME`, `GOMODCACHE`, `npm_config_cache` compartidos. `target/` y `node_modules/` por ejemplo.

**Bases de datos**: `docker-compose.yml` con postgres y mysql long-running. Por ejecucion, se crea una DB fresca con hash, se cargan schemas pre-definidos de `db-templates/`, y se inyectan credenciales como env vars al runner.

**UI**: editor multi-tab con CodeMirror, panel de consola con streaming, sidebar tree, galeria de cards, theory viewer, dialogos de favoritos/pending, panel opcional de inspeccion de DB.

**Vim mode**: configurable via `vim-shortcuts.yaml`, con motions custom para tabs (`gt`/`gT`/`<leader>1..9`) y panels (`<C-w>h/j/k/l`).

**Ejercicios**: locked files, hints, soluciones, compare pairs — exactamente igual que LearnWeb pero adaptado al runner nativo.

**Persistencia**: dotfiles `.favorites`, `.pending`, `.hiddens` en la raiz del repo.

**Plataforma**: solo Linux (Fedora 39+ y Debian 12+). Verifica toolchains + container engine al arrancar.

**Tests**: `node --test`. Empieza con parser y avanza a integracion con runners reales.

**Empieza por**: Go single-file MVP (Fase 1 del roadmap). Ten algo corriendo en una tarde. DB y Docker son fases tardias (10 y 11), no las hagas hasta tener los lenguajes solidos.

---

## 28. Pregunta de oro

Si en algun momento dudas: **mira como lo hace LearnWeb**. La arquitectura, el modelo de contenido, los componentes, el sistema de ejercicios — todo es directamente aplicable. La unica diferencia importante es el runner: en vez de iframe + esbuild, es child_process + compilador nativo + SSE + opcionalmente containers para DBs.

Buena suerte construyendo LearnSystems.

---

## 29. Node.js — guia detallada

Node.js es el cuarto lenguaje soportado. Es interpretado/JIT, sin paso de compilacion explicito (excepto TypeScript), y tiene el ecosistema npm enorme. Esto lo hace ideal para enseñar JavaScript moderno, async/await, modulos ESM, y cliente HTTP/DB.

### Bloque legacy (single-file Node.js)

```markdown
---
language: node
example_description: "Hola mundo en Node"
example_stage: minimal
---

# Node

```javascript
console.log('Hola desde Node', process.version);
```
```

- El bloque puede ser `# Node`, `# JavaScript` o `# Node.js`.
- Lenguaje del fenced block: `javascript` o `js`.
- Por default ejecuta como ESM (Node 22+ con `--experimental-default-type=module` o detectar via heuristic).
- Si quieres CommonJS explicito, usa `language: node-cjs` o pon `module: commonjs` en el frontmatter.

### Single-file TypeScript

```markdown
---
language: typescript
example_description: "TS con tipos basicos"
---

# TypeScript

```typescript
type Person = { name: string; age: number };
const ada: Person = { name: 'Ada Lovelace', age: 36 };
console.log(`${ada.name} tiene ${ada.age} anos`);
```
```

- Se ejecuta directamente con `tsx` (no genera `.js` intermedio).
- `tsx` debe estar instalado (`npm i -g tsx`) o el runner usa `npx tsx`.
- Sin `tsconfig.json` necesario.

### Multi-file Node.js (ESM + dependencias)

```markdown
---
language: node
mode: multi-file
entry: src/index.js
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "exercise",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "chalk": "^5.3.0",
    "lodash-es": "^4.17.21"
  }
}
```

## @file src/index.js
## @lang javascript
## @role entry

```javascript
import chalk from 'chalk';
import { sortBy } from 'lodash-es';
import { greet } from './utils.js';

const users = [
  { name: 'Carol', age: 30 },
  { name: 'Bob', age: 25 },
  { name: 'Alice', age: 28 },
];

const sorted = sortBy(users, 'age');
for (const user of sorted) {
  console.log(chalk.cyan(greet(user.name)));
}
```

## @file src/utils.js
## @lang javascript
## @role module

```javascript
export function greet(name) {
  return `Hola, ${name}!`;
}
```
```

### Multi-file TypeScript con package.json

```markdown
---
language: typescript
mode: multi-file
entry: src/index.ts
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "exercise",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "tsx": "^4.0.0"
  }
}
```

## @file src/index.ts
## @lang typescript
## @role entry

```typescript
import { z } from 'zod';

const UserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  age: z.number().int().positive(),
});

type User = z.infer<typeof UserSchema>;

const input = { name: 'Ada', email: 'ada@example.com', age: 36 };
const result = UserSchema.safeParse(input);

if (result.success) {
  const user: User = result.data;
  console.log('Usuario valido:', user);
} else {
  console.error('Error:', result.error.format());
}
```
```

### Reglas de Node.js

1. **`@role` validos para Node**: `entry`, `module`, `manifest` (`package.json`), `config` (`tsconfig.json`, `.env`), `data` (json, txt), `style` (no aplica), `script`.
2. **`@lang` validos**: `javascript`, `typescript`, `json`, `txt`, `env`.
3. **Imports relativos**: usa `./path.js` con extension explicita (ESM moderno requiere extension). Para TS, usa `./path.js` aunque el archivo sea `.ts` (Node lo resuelve via tsx).
4. **CommonJS** (`require`): si el ejemplo lo usa, omitir `"type": "module"` del package.json y usar archivos `.cjs` o sin type module.
5. **package.json es opcional**: si no hay, el runner ejecuta directamente sin `npm install`. Util para ejemplos sin dependencias.
6. **Dependencies de devDependencies**: el runner instala AMBAS (`npm install` por defecto), no usa `--production`.
7. **Built-ins de Node**: `fs/promises`, `path`, `crypto`, `http`, `fetch` (built-in en 18+) — todo disponible sin dependencias.

### Frontmatter especifico Node

```yaml
---
language: node                 # o "typescript"
mode: multi-file
entry: src/index.js
package_manager: pnpm          # opcional, default npm
node_version: 22               # hint, no fuerza version
typescript: true               # auto si entry es .ts
tsconfig: false                # true = compila con tsc, false = ejecuta con tsx
env: "API_KEY=demo|DEBUG=1"    # env vars custom
---
```

### Conexion a bases de datos desde Node

Node es probablemente el lenguaje mas comun para enseñar acceso a DB. Drivers recomendados:

| DB | Driver npm |
|----|------------|
| SQLite | `better-sqlite3` (sincrono, simple) o `sqlite3` (async) |
| PostgreSQL | `pg` (low-level) o `postgres` (mas moderno) |
| MySQL | `mysql2` (con `/promise` para async/await) |
| ORM cross-DB | `drizzle-orm` o `kysely` |

Ejemplo combinado: Node + Postgres

```markdown
---
language: node
mode: multi-file
entry: src/index.js
database: postgres
db_schema: employees
db_seed: true
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "exercise",
  "type": "module",
  "dependencies": {
    "pg": "^8.11.0"
  }
}
```

## @file src/index.js
## @lang javascript
## @role entry

```javascript
import pg from 'pg';

const client = new pg.Client({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

await client.connect();
const { rows } = await client.query(
  'SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 5'
);
for (const row of rows) {
  console.log(`${row.name}: $${row.salary}`);
}
await client.end();
```
```

Cuando la app detecta `database: postgres`, automaticamente:
1. Verifica que el container de postgres esta corriendo
2. Crea una database fresca
3. Carga `db-templates/postgres/employees/schema.sql` y `seed.sql`
4. Inyecta `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `DB_URL` como env vars
5. Ejecuta el codigo Node
6. Al terminar, drop database (o lo deja para debug si `db_persistent: true`)

---

## 30. Bases de datos via containers

Esta seccion explica el sistema completo de integracion con bases de datos.

### Decisiones de arquitectura

| Decision | Por que |
|----------|---------|
| **Long-running containers** (no por-run) | Arrancar postgres por cada ejecucion = 3-5s. Inaceptable para learning loop. Container compartido = ~200ms para crear DB + cargar schema. |
| **DB fresca por ejecucion** (CREATE DATABASE) | Aislamiento entre ejemplos. Sin estado cruzado. Cleanup trivial. |
| **Schemas en `db-templates/`** | Reutilizables, version-controlled, faciles de generar por IA. |
| **Hash-based DB names** (`learn_<hash>`) | Idempotencia: misma ejecucion = mismo nombre = reusa si existe (con `db_persistent`). |
| **SQLite sin container** | SQLite es solo una libreria. Cero infraestructura. |
| **Cleanup en startup, no por-run** | Mas simple. Drop databases `learn_*` al arrancar el server. Opcional: cron interno cada hora. |

### docker-compose.yml

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: learn-systems-postgres
    environment:
      POSTGRES_USER: learn
      POSTGRES_PASSWORD: learn
      POSTGRES_DB: learn
    ports:
      - "127.0.0.1:5433:5432"
    volumes:
      - learn-pg-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U learn"]
      interval: 2s
      timeout: 2s
      retries: 10
    networks:
      - learn-systems-net

  mysql:
    image: mysql:8
    container_name: learn-systems-mysql
    environment:
      MYSQL_ROOT_PASSWORD: rootlearn
      MYSQL_USER: learn
      MYSQL_PASSWORD: learn
      MYSQL_DATABASE: learn
    ports:
      - "127.0.0.1:3307:3306"
    volumes:
      - learn-mysql-data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-u", "learn", "-plearn"]
      interval: 2s
      timeout: 2s
      retries: 10
    networks:
      - learn-systems-net

volumes:
  learn-pg-data:
  learn-mysql-data:

networks:
  learn-systems-net:
    name: learn-systems-net
```

Notas:
- **Bind a 127.0.0.1** explicito — no exponer a la red.
- **Puertos 5433/3307** (no 5432/3306) para no chocar con instalaciones del usuario.
- **Volumes nombrados** para que los datos persistan entre `docker compose down/up`.
- **Healthchecks** porque `cargo run` puede ser mas rapido que el startup de postgres.
- **Network compartida** con los containers de Docker examples (Fase 11).

### `databaseManager.js` — pseudocodigo completo

```javascript
import pg from 'pg';
import mysql from 'mysql2/promise';
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';

const TEMPLATES_DIR = path.join(import.meta.dirname, '../../db-templates');

function dbName(hash) {
    return `learn_${hash.slice(0, 12)}`;
}

async function loadTemplate(db, schemaName) {
    if (!schemaName) return { schema: null, seed: null };
    const dir = path.join(TEMPLATES_DIR, db, schemaName);
    const schema = await fs.readFile(path.join(dir, 'schema.sql'), 'utf8').catch(() => null);
    const seed = await fs.readFile(path.join(dir, 'seed.sql'), 'utf8').catch(() => null);
    return { schema, seed };
}

// PostgreSQL
async function setupPostgres(example, hash, tempDir) {
    const name = dbName(hash);
    const admin = new pg.Client({
        host: '127.0.0.1', port: 5433,
        user: 'learn', password: 'learn',
        database: 'learn',
    });
    await admin.connect();
    try {
        await admin.query(`DROP DATABASE IF EXISTS ${name}`);
        await admin.query(`CREATE DATABASE ${name}`);
    } finally {
        await admin.end();
    }

    const userClient = new pg.Client({
        host: '127.0.0.1', port: 5433,
        user: 'learn', password: 'learn',
        database: name,
    });
    await userClient.connect();
    try {
        const { schema, seed } = await loadTemplate('postgres', example.frontmatter.db_schema);
        if (schema) await userClient.query(schema);
        if (seed && example.frontmatter.db_seed !== false) await userClient.query(seed);
        if (example.frontmatter.db_init_sql) await userClient.query(example.frontmatter.db_init_sql);
    } finally {
        await userClient.end();
    }

    return {
        DB_HOST: '127.0.0.1',
        DB_PORT: '5433',
        DB_USER: 'learn',
        DB_PASS: 'learn',
        DB_NAME: name,
        DB_URL: `postgres://learn:learn@127.0.0.1:5433/${name}`,
    };
}

// MySQL — analogo a Postgres pero con `mysql2/promise`
async function setupMysql(example, hash, tempDir) {
    const name = dbName(hash);
    const admin = await mysql.createConnection({
        host: '127.0.0.1', port: 3307,
        user: 'learn', password: 'learn',
    });
    try {
        await admin.query(`DROP DATABASE IF EXISTS ${name}`);
        await admin.query(`CREATE DATABASE ${name}`);
    } finally {
        await admin.end();
    }

    const userConn = await mysql.createConnection({
        host: '127.0.0.1', port: 3307,
        user: 'learn', password: 'learn',
        database: name,
        multipleStatements: true,
    });
    try {
        const { schema, seed } = await loadTemplate('mysql', example.frontmatter.db_schema);
        if (schema) await userConn.query(schema);
        if (seed && example.frontmatter.db_seed !== false) await userConn.query(seed);
    } finally {
        await userConn.end();
    }

    return {
        DB_HOST: '127.0.0.1',
        DB_PORT: '3307',
        DB_USER: 'learn',
        DB_PASS: 'learn',
        DB_NAME: name,
        DB_URL: `mysql://learn:learn@127.0.0.1:3307/${name}`,
    };
}

// SQLite — solo un archivo en el temp dir
async function setupSqlite(example, hash, tempDir) {
    const dbPath = path.join(tempDir, 'data.db');
    const db = new Database(dbPath);
    try {
        const { schema, seed } = await loadTemplate('sqlite', example.frontmatter.db_schema);
        if (schema) db.exec(schema);
        if (seed && example.frontmatter.db_seed !== false) db.exec(seed);
    } finally {
        db.close();
    }
    return {
        DB_PATH: dbPath,
        DB_URL: `sqlite://${dbPath}`,
    };
}

export async function setupDatabase(example, hash, tempDir) {
    const db = example.frontmatter.database;
    if (!db) return null;
    if (db === 'sqlite') return setupSqlite(example, hash, tempDir);
    if (db === 'postgres') return setupPostgres(example, hash, tempDir);
    if (db === 'mysql') return setupMysql(example, hash, tempDir);
    throw new Error(`Unknown database: ${db}`);
}

export async function teardownDatabase(example, hash) {
    const db = example.frontmatter.database;
    if (!db || db === 'sqlite') return;
    if (example.frontmatter.db_persistent) return;

    const name = dbName(hash);
    if (db === 'postgres') {
        const admin = new pg.Client({
            host: '127.0.0.1', port: 5433,
            user: 'learn', password: 'learn',
            database: 'learn',
        });
        await admin.connect();
        await admin.query(`DROP DATABASE IF EXISTS ${name}`).catch(() => {});
        await admin.end();
    } else if (db === 'mysql') {
        const admin = await mysql.createConnection({
            host: '127.0.0.1', port: 3307,
            user: 'learn', password: 'learn',
        });
        await admin.query(`DROP DATABASE IF EXISTS ${name}`).catch(() => {});
        await admin.end();
    }
}

export async function ensureContainersRunning(engine) {
    const need = ['learn-systems-postgres', 'learn-systems-mysql'];
    for (const container of need) {
        const status = await execAsync(`${engine} ps -q -f name=${container}`);
        if (!status.stdout.trim()) {
            await execAsync(`${engine} compose up -d ${container.replace('learn-systems-', '')}`);
        }
    }
    // Espera healthchecks
    await waitForHealthy(engine, need);
}

export async function cleanupOrphanDatabases() {
    // Al arrancar: drop todas las DBs learn_* que tengan > 24h
    // (o simplemente todas, si el server arranca limpio)
    // Implementacion: query a pg_database y information_schema.schemata
}
```

### Schemas pre-definidos (`db-templates/`)

Ejemplo: `db-templates/postgres/employees/schema.sql`

```sql
CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE employees (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(200) UNIQUE,
    salary NUMERIC(10, 2) NOT NULL,
    department_id INT REFERENCES departments(id),
    hired_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE INDEX idx_employees_dept ON employees(department_id);
```

`db-templates/postgres/employees/seed.sql`:

```sql
INSERT INTO departments (name) VALUES
    ('Engineering'),
    ('Marketing'),
    ('Sales'),
    ('HR');

INSERT INTO employees (name, email, salary, department_id) VALUES
    ('Ada Lovelace', 'ada@example.com', 95000, 1),
    ('Alan Turing', 'alan@example.com', 110000, 1),
    ('Grace Hopper', 'grace@example.com', 105000, 1),
    ('Linus Torvalds', 'linus@example.com', 120000, 1),
    ('Margaret Hamilton', 'margaret@example.com', 98000, 1),
    ('Bob Sales', 'bob@example.com', 65000, 3),
    ('Carol HR', 'carol@example.com', 70000, 4);
```

Templates iniciales recomendados:
- `employees` — clasico de departments + employees
- `ecommerce` — products, customers, orders, order_items
- `blog` — users, posts, comments, tags
- `library` — books, authors, members, loans

Cada uno disponible en las 3 variantes (postgres, mysql, sqlite) con sintaxis adaptada.

### Endpoints adicionales para DB

| Endpoint | Metodo | Proposito |
|----------|--------|-----------|
| `/api/db/templates` | GET | Lista de schemas disponibles por DB |
| `/api/db/inspect` | POST `{db, name}` | Devuelve tablas y columnas de una DB activa (para el panel inspector) |
| `/api/db/query` | POST `{db, name, sql}` | Ejecuta SQL ad-hoc (solo SELECTs por seguridad) |
| `/api/db/health` | GET | Verifica que postgres y mysql containers estan up |

### `DatabaseInspector` (componente opcional)

Panel lateral que muestra:
- Tablas de la DB activa del run actual
- Click en una tabla → muestra schema (columnas, tipos, indices)
- Input de query para ejecutar SELECT ad-hoc y ver resultados
- Util para que el usuario "vea" la DB mientras hace ejercicios

---

## 31. Docker como topic de aprendizaje

Docker es el quinto pilar de LearnSystems. Tiene su propio runner especial.

### Por que un runner propio para Docker

Los lenguajes (C/Rust/Go/Node) producen un binario o ejecutan un script. Docker es diferente:
- El "codigo" del usuario es un Dockerfile + sources
- "Ejecutar" significa: build + run + ver output del container
- Los conceptos a aprender son: imagenes, capas, COPY, RUN, CMD, ENTRYPOINT, ENV, EXPOSE, VOLUME

### Bloque legacy (single Dockerfile)

```markdown
---
language: docker
example_description: "Hola mundo en alpine"
example_stage: minimal
---

# Dockerfile

```dockerfile
FROM alpine:latest
CMD ["echo", "Hola desde Docker"]
```
```

El runner:
1. Escribe `Dockerfile` al temp dir
2. `docker build -t learn-systems-<hash> .`
3. `docker run --rm learn-systems-<hash>`
4. `docker rmi learn-systems-<hash>` al terminar (salvo `docker_keep: true`)

### Multi-file Docker (Dockerfile + sources)

```markdown
---
language: docker
mode: multi-file
example_description: "Servidor Node en container"
---

## @file Dockerfile
## @lang dockerfile
## @role entry

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json .
RUN npm install --omit=dev
COPY src ./src
EXPOSE 3000
CMD ["node", "src/server.js"]
```

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "demo",
  "type": "module",
  "dependencies": {
    "express": "^4.18.0"
  }
}
```

## @file src/server.js
## @lang javascript
## @role module

```javascript
import express from 'express';
const app = express();
app.get('/', (req, res) => res.send('Hola desde container Node'));
app.listen(3000, () => console.log('Servidor escuchando en 3000'));
// Cerrar despues de 5 segundos para que el run termine
setTimeout(() => process.exit(0), 5000);
```
```

### Multi-file Docker Compose

```markdown
---
language: docker
mode: multi-file
docker_compose: true
example_description: "Web server con Redis"
---

## @file docker-compose.yml
## @lang yaml
## @role entry

```yaml
services:
  web:
    build: .
    ports:
      - "8080:8080"
    depends_on:
      - cache
    environment:
      REDIS_URL: redis://cache:6379

  cache:
    image: redis:alpine
```

## @file Dockerfile
## @lang dockerfile
## @role module

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json .
RUN npm install --omit=dev
COPY app.js .
CMD ["node", "app.js"]
```

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "demo",
  "type": "module",
  "dependencies": {
    "express": "^4.18.0",
    "redis": "^4.6.0"
  }
}
```

## @file app.js
## @lang javascript
## @role module

```javascript
import express from 'express';
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();
await redis.set('counter', '0');

const app = express();
app.get('/', async (req, res) => {
  const n = await redis.incr('counter');
  res.send(`Visitas: ${n}`);
});
app.listen(8080);
setTimeout(() => process.exit(0), 5000);
```
```

Con `docker_compose: true`, el runner ejecuta `docker compose up --build --abort-on-container-exit`.

### Reglas Docker

1. **`@role entry`** es el `Dockerfile` o el `docker-compose.yml`.
2. **Otros archivos** se copian al build context y pueden ser referenciados desde el Dockerfile via `COPY`.
3. **Cleanup**: el runner borra la imagen tras el run salvo `docker_keep: true`. Para compose, hace `docker compose down -v` al terminar.
4. **Network**: todos los containers van a `learn-systems-net` para que puedan comunicarse pero no acceder al host directamente.
5. **Timeout**: por defecto 60s para Docker (mas que para lenguajes porque builds son lentos).
6. **Builds rapidos**: cachear capas. Docker/Podman hacen esto automaticamente por hash de cada step del Dockerfile.

### Imagenes pre-pulled (opcional)

Al arrancar el server, hacer pull en background de imagenes comunes para que el primer build sea rapido:

```javascript
const COMMON_IMAGES = [
    'alpine:latest',
    'node:20-alpine',
    'node:22-alpine',
    'python:3-slim',
    'nginx:alpine',
    'redis:alpine',
    'postgres:16-alpine',
    'mysql:8',
];

async function prePullImages(engine) {
    for (const img of COMMON_IMAGES) {
        execAsync(`${engine} pull ${img}`).catch(() => {});  // fire and forget
    }
}
```

### Topics didacticos sugeridos para Docker

- **ch07-docker-basics**
  - top01-hello — `FROM alpine` + `CMD echo`
  - top02-layers — entender que cada `RUN` crea una capa
  - top03-copy-vs-add — diferencia entre `COPY` y `ADD`
  - top04-env-vars — `ENV` y como usarlos en el codigo
  - top05-expose-ports — `EXPOSE` y `-p`
  - top06-volumes — montar directorios desde el host
  - top07-multi-stage — builds de varias etapas para imagenes pequeñas
  - top08-docker-compose — multiples servicios
  - top09-networks — comunicacion entre containers
  - top10-best-practices — `.dockerignore`, capas eficientes, usuarios no-root

---

## 32. Recomendaciones adicionales (decisiones de diseño)

Esta seccion contiene recomendaciones que NO son requisitos pero que mejoran significativamente la app si las implementas desde el inicio.

### Container engine: prefiere Podman sobre Docker

- **Podman** es rootless por defecto, no requiere daemon, mas seguro.
- En Fedora viene preinstalado y es el estandar.
- En Debian, Docker es mas comun pero Podman tambien funciona.
- **CLI compat**: `podman` acepta los mismos comandos que `docker` (build, run, ps, images, network).
- `podman compose` requiere `podman-compose` separado en algunas distros, pero funciona igual.
- **Detecta y usa el que esta disponible** (`which podman || which docker`), prefiere Podman si ambos estan.

### Package manager Node: pnpm > npm

- pnpm es ~3-5x mas rapido que npm.
- Usa **content-addressable store** en `~/.local/share/pnpm/store` — una sola copia de cada paquete en disco.
- 100% compatible con `package.json` y `node_modules`.
- Recomendalo en la UI cuando el usuario crea su primer ejemplo Node con dependencias.
- **Pero soporta ambos** — algunos paquetes problematicos solo funcionan con npm. El `package_manager` del frontmatter da la opcion.

### TypeScript: tsx > ts-node > tsc

- **tsx** es una libreria moderna que ejecuta TypeScript directamente sin compilacion intermedia.
- Mas rapido que ts-node, mas simple que `tsc && node`.
- No requiere `tsconfig.json` para funcionar.
- Si el ejemplo necesita type-checking estricto, anade `tsconfig: true` al frontmatter para que el runner haga `tsc --noEmit && tsx`.

### Network isolation para containers

- Crea una network dedicada al arrancar el server: `learn-systems-net`
- Todos los containers (DBs, ejercicios de Docker) la usan
- Beneficios:
  - Containers de ejercicios pueden hablar con postgres/mysql sin exponer puertos al host
  - Aislamiento del usuario (un container malicioso no puede escanear la red del host directamente)
- Crea con: `docker network create --driver bridge learn-systems-net`

### Pre-pulling de imagenes comunes

- Al arrancar el server, en background, hacer pull de imagenes comunes (alpine, node, nginx, postgres, mysql, redis).
- No bloquea el arranque (fire-and-forget).
- Beneficio: el primer ejercicio de Docker que el usuario haga no necesita esperar 30s para descargar la imagen base.

### Live reload opcional

- Boton "Auto-run" en la UI: cuando esta activado, cada vez que el usuario guarda (Ctrl+S o `:w`) re-ejecuta automaticamente.
- Util para iteracion rapida en ejercicios.
- Implementacion: hook al evento `onSave` del editor que llama `_runCurrentExample()`.

### ANSI colors en la consola

- `cargo`, `rustc`, `go`, `gcc`, `npm`, `tsx` emiten output con codigos ANSI (colores rojo/verde/amarillo).
- Si los strippeas, el output se ve plano.
- Usa una libreria como `ansi_up` o implementa un parser simple para convertir codigos a `<span style="color:...">`.
- Esto hace que los errores sean MUCHO mas legibles.

### Error parsing por compilador

Cada compilador tiene su propio formato de errores. Implementa parsers especificos:

| Compilador | Formato tipico |
|------------|----------------|
| `gcc` | `file.c:LINE:COL: error: MSG` |
| `rustc` | Multi-linea con `--> file.rs:LINE:COL` o JSON con `--error-format=json` |
| `go` | `./file.go:LINE:COL: MSG` |
| `tsc` | `file.ts(LINE,COL): error TSXXXX: MSG` |
| `node` | Stack trace estandar de JS |

Despues de cada run fallido, parsea el stderr y marca las lineas en el editor con un gutter rojo. Click muestra el mensaje completo.

### Health check completo al arrancar

```javascript
async function fullHealthCheck() {
    return {
        toolchains: await checkToolchains(),    // gcc, rustc, cargo, go, node, npm, tsx
        containers: await checkContainerEngine(), // podman o docker disponible
        databases: await checkDatabaseContainers(), // postgres y mysql up?
        diskSpace: await checkDiskSpace('/tmp'),    // > 1GB libre
        permissions: await checkPermissions(),      // puede escribir a /tmp/learn-systems
    };
}
```

El frontend muestra un panel de health al arrancar. Verde si todo OK, amarillo con instrucciones si falta algo opcional, rojo si falta algo critico.

### Resource limits con systemd-run o nsjail

Para uso personal local probablemente no lo necesitas, pero si te preocupa loops infinitos:

```bash
systemd-run --user --scope \
    -p MemoryMax=512M \
    -p CPUQuota=50% \
    -p TasksMax=100 \
    --quiet \
    /tmp/learn-systems/<hash>/program
```

Esto limita el child process a 512MB de RAM y 50% de un CPU. Si excede memoria, lo mata. Funciona en Fedora y Debian recientes con systemd.

### Auto-detect lenguaje al crear ejemplo

Cuando el usuario crea un ejemplo nuevo, no le obligues a especificar `language` manualmente. En la UI, muestra un selector con los lenguajes soportados y autorellena el frontmatter + un template basico.

### Snippets de codigo en main.md (theory)

`marked` + `highlight.js` ya da highlighting. Anade tambien:
- Boton "Try this" en cada snippet de la teoria que crea un ejemplo nuevo con ese codigo
- Boton "Copy" para copiar al clipboard
- Esto convierte la teoria en interactiva sin tener que crear un .md de ejemplo para cada snippet

### Vim motions completos

Mas alla de `gt`/`gT` para tabs:

```yaml
shortcuts:
  # Tabs
  - { keys: "gt", mode: normal, action: next-tab }
  - { keys: "gT", mode: normal, action: prev-tab }
  - { keys: "<leader>1", mode: normal, action: goto-tab, args: [1] }
  - { keys: "<leader>2", mode: normal, action: goto-tab, args: [2] }
  - { keys: "<leader>9", mode: normal, action: goto-tab, args: [9] }
  - { keys: "<leader>0", mode: normal, action: goto-last-tab }
  - { keys: "<leader>x", mode: normal, action: close-tab }
  - { keys: "<leader>n", mode: normal, action: new-tab }

  # Panels (splits)
  - { keys: "<C-w>h", mode: normal, action: focus-left-panel }
  - { keys: "<C-w>j", mode: normal, action: focus-down-panel }
  - { keys: "<C-w>k", mode: normal, action: focus-up-panel }
  - { keys: "<C-w>l", mode: normal, action: focus-right-panel }
  - { keys: "<C-w>v", mode: normal, action: split-vertical }
  - { keys: "<C-w>s", mode: normal, action: split-horizontal }
  - { keys: "<C-w>q", mode: normal, action: close-panel }

  # App actions
  - { keys: "<leader>r", mode: normal, action: run }
  - { keys: "<leader>R", mode: normal, action: stop }
  - { keys: "<leader>s", mode: normal, action: save }
  - { keys: "<leader>c", mode: normal, action: toggle-console }
  - { keys: "<leader>e", mode: normal, action: focus-editor }
  - { keys: "<leader>t", mode: normal, action: toggle-theory }
  - { keys: "<leader>g", mode: normal, action: focus-gallery }
  - { keys: "<leader>f", mode: normal, action: open-favorites }
  - { keys: "<leader>p", mode: normal, action: open-pending }
  - { keys: "<leader>F", mode: normal, action: toggle-favorite }
  - { keys: "<leader>P", mode: normal, action: toggle-pending }

  # Topic navigation
  - { keys: "]e", mode: normal, action: next-example }
  - { keys: "[e", mode: normal, action: prev-example }
  - { keys: "]t", mode: normal, action: next-topic }
  - { keys: "[t", mode: normal, action: prev-topic }
```

Tambien ex commands:
```yaml
ex_commands:
  - { name: "run", action: run }
  - { name: "stop", action: stop }
  - { name: "build", action: build-only }
  - { name: "next", action: next-tab }
  - { name: "prev", action: prev-tab }
  - { name: "tab", action: goto-tab }   # :tab 3
```

Implementacion: lee el yaml, registra cada shortcut con `Vim.map(keys, `:${action}<CR>`, mode)` y cada ex command con `Vim.defineEx(name, '', () => actions[name]())`.

### Anti-patrones adicionales (con DBs y Docker)

11. **No crees containers por-run.** Demasiado lento. Long-running compartidos + `CREATE DATABASE` por hash.
12. **No uses el usuario root del DB en el codigo del ejemplo.** Crea un usuario `learn` con permisos limitados (DDL en su propia DB unicamente).
13. **No expongas los puertos de los DBs al exterior.** Bind a `127.0.0.1` siempre.
14. **No olvides el cleanup de DBs.** Acumular `learn_<hash>` databases ocupa espacio. Cleanup en startup como minimo.
15. **No mezcles la network del host con la network de los containers.** Aislamiento siempre.
16. **No hardcodees los puertos 5432/3306.** Usa 5433/3307 (o configurables) para no chocar con instalaciones del usuario.
17. **No olvides healthchecks en docker-compose.yml.** Sin healthchecks, el primer query al startup falla porque la DB todavia no esta lista.
18. **No uses `docker exec` para crear DBs.** Es muchisimo mas lento que conectarse desde Node con el driver. Usa `pg.Client` directamente.

---

## 33. Resumen de archivos nuevos respecto a la version original

Si ya tienes la guia original (sin Node/DB/Docker), estos son los archivos nuevos que debes anadir:

| Archivo | Proposito |
|---------|-----------|
| `docker-compose.yml` | Containers de DBs |
| `db-templates/{postgres,mysql,sqlite}/<schema>/{schema,seed}.sql` | Schemas reutilizables |
| `docker-templates/<base>/Dockerfile` | Dockerfiles base reutilizables |
| `src/utils/runner/nodeRunner.js` | Runner de Node/TS |
| `src/utils/runner/dockerRunner.js` | Runner de Docker |
| `src/utils/runner/databaseManager.js` | Crea/dropea DBs, carga schemas |
| `src/components/DatabaseInspector.js` | Panel opcional para ver tablas |
| `src/editor/nodeLanguage.js` | Extension CodeMirror para JS/TS |
| `src/editor/dockerfileLanguage.js` | Extension CodeMirror para Dockerfile |
| `src/editor/sqlLanguage.js` | Extension CodeMirror para SQL |
| `skills/learnsystems-database-authoring/SKILL.md` | Guia para crear ejemplos con DB |
| `skills/learnsystems-docker-authoring/SKILL.md` | Guia para crear ejemplos de Docker |
| `tests/runner-node.test.mjs` | Tests del runner Node |
| `tests/runner-docker.test.mjs` | Tests del runner Docker |
| `tests/database-manager.test.mjs` | Tests de creacion/cleanup de DBs |

Y los archivos existentes que necesitan extension:

| Archivo | Cambio |
|---------|--------|
| `package.json` | Anadir deps: `pg`, `mysql2`, `better-sqlite3`, `js-yaml` (para parsear vim-shortcuts) |
| `server.js` | Anadir endpoints `/api/db/*`, llamar a `setupDatabase`/`teardownDatabase` en `/api/run` |
| `src/utils/markdown/constants.js` | Anadir keys nuevas a `KNOWN_METADATA_KEYS` (database, db_schema, etc.) |
| `src/utils/runner.js` | Routing a `nodeRunner` y `dockerRunner` |
| `src/main.js` | Inicializar `DatabaseInspector` opcional |
| `index.html` | Boton de toggle para inspector de DB, panel correspondiente |
