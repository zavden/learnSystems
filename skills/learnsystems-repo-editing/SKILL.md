# Skill: LearnSystems Repo Editing

Guia para modificar el codigo de la app LearnSystems.

## Arquitectura

```
Frontend (Vite, puerto 5173)     Backend (Express, puerto 3000)
  src/main.js                      server.js
  src/components/                    /api/run (SSE)
    Editor.js (CodeMirror 6)         /api/tree, /api/example, /api/theory
    Console.js                       /api/favorites, /api/pending, /api/hidden
    Sidebar.js                       Runners: Go, C, Rust, Node
    Gallery.js
    TheoryViewer.js
    ExercisePanel.js
  src/editor/
    languages.js                   material/
    vimSupport.js                    chXX/secXX/topXX/main.md + examples/
    diagnostics.js
  src/utils/
    api.js (cliente HTTP + SSE)
    markdown/ (parser)
```

## Stack

- **Frontend**: Vite + JS vanilla + CodeMirror 6 + marked + highlight.js
- **Backend**: Express + child_process.spawn + SSE
- **Lenguajes soportados**: C (gcc), Rust (rustc/cargo), Go, Node.js/TypeScript (tsx)

## Convenciones

- **ES Modules**: `type: module` en package.json, imports con `.js`
- **Async I/O**: siempre `fs/promises`, nunca `readFileSync`
- **CSS modular**: archivos numerados en `src/styles/`
- **Sin frameworks UI**: vanilla JS + DOM API
- **Bind a 127.0.0.1**: no exponer a la red
- **Path traversal**: validar en todos los endpoints

## Archivos clave

| Archivo | Proposito |
|---------|-----------|
| `server.js` | Backend completo: endpoints, runners, SSE |
| `src/main.js` | Clase App, wiring de componentes |
| `src/components/Editor.js` | CodeMirror multi-tab, vim, hidden tabs |
| `src/components/Console.js` | Output streaming, resize, posicion |
| `src/editor/vimSupport.js` | Vim mode, leader key, shortcuts |
| `src/utils/markdown/parsers.js` | Parser de ejemplos .md |
| `src/utils/api.js` | Cliente fetch + SSE streaming |

## Runners (en server.js)

Cada runner: `hashFiles` → `ensureTmpDir` → `writeVirtualFiles` → `spawn` → SSE stream.

- **Go**: `go run` (single) / `go mod tidy` + `go run ./...` (multi)
- **C**: `gcc` con `build:` custom o default
- **Rust**: `rustc` (single) / `cargo build` con `CARGO_TARGET_DIR` compartido (multi)
- **Node**: `node`/`tsx` con cache npm por hash de package.json

## Cache

- `CARGO_HOME`: `/tmp/learn-systems/.cargo` (crates descargados)
- `CARGO_TARGET_DIR`: `/tmp/learn-systems/.cargo-target` (builds compartidos)
- `GOMODCACHE`: `/tmp/learn-systems/.gomod`
- `npm_config_cache`: `/tmp/learn-systems/.npm-cache`
- `.pkg-installed`: hash de package.json para evitar reinstalar
