# LearnSystems

App local para aprender **C, Rust, Go y Node.js** de forma simultanea con un editor de codigo, compilacion en vivo y streaming de salida.

## Que es

LearnSystems es un editor de codigo local con:

- Editor multi-archivo con CodeMirror 6 y tema One Dark
- Compilacion y ejecucion de C, Rust, Go y Node.js/TypeScript en el servidor local
- Streaming de salida en tiempo real via SSE (stdout/stderr)
- Sistema de contenido educativo en archivos Markdown
- Sistema de ejercicios con instrucciones, pistas y soluciones
- Galeria de ejemplos navegable con stage badges
- Panel de teoria con rendering Markdown
- Favoritos, pendientes y capitulos ocultos
- Modo Vim con indicador de modo, leader key (Space) y motions
- Consola redimensionable y posicionable (derecha/abajo)

## Requisitos

### Fedora

```bash
sudo dnf install -y nodejs npm gcc make rust cargo golang git
```

### Debian

```bash
sudo apt install -y nodejs npm build-essential rustc cargo golang-go git
```

TypeScript (opcional):

```bash
npm install -g tsx
```

## Instalacion

```bash
git clone <repo-url> learn-systems
cd learn-systems
npm install
```

## Uso

```bash
npm run dev
```

Abre `http://localhost:5173` en el navegador.

- **Vite** sirve el frontend en el puerto 5173
- **Express** sirve la API en el puerto 3000 (proxy automatico via Vite)

## Estructura del proyecto

```
learn-systems/
├── server.js              # Backend Express: runners, SSE, API
├── index.html             # Shell HTML
├── vite.config.js         # Vite + proxy
├── package.json
│
├── material/              # Contenido educativo
│   ├── ch01-go-basics/
│   ├── ch02-c-basics/
│   ├── ch03-rust-basics/
│   └── ch04-nodejs-basics/
│       └── secXX/topXX/
│           ├── main.md        # Teoria
│           └── examples/      # Ejemplos ejecutables
│               └── ex01.md
│
├── src/
│   ├── main.js            # Entry point frontend
│   ├── components/        # Editor, Console, Sidebar, Gallery, etc.
│   ├── editor/            # Vim, diagnostics, languages
│   ├── utils/             # API client, markdown parser
│   └── styles/            # CSS modular (01-base, 02-layout, ...)
│
├── skills/                # Guias para IAs
└── TODO.md                # Roadmap del proyecto
```

## Shortcuts (modo Vim)

| Atajo | Modo | Accion |
|-------|------|--------|
| `Ctrl+Enter` | todos | Ejecutar |
| `Ctrl+S` | todos | Guardar |
| `Shift+H` | normal | Tab anterior |
| `Shift+L` | normal | Tab siguiente |
| `Ctrl+Shift+H` | normal | Mover tab a la izquierda |
| `Ctrl+Shift+L` | normal | Mover tab a la derecha |
| `gt` / `gT` | normal | Tab siguiente/anterior |
| `Space h` | normal | `:noh` (quitar resaltado) |
| `Space r` | normal | Ejecutar programa |
| `Space R` | normal | Detener ejecucion |
| `Space t` | normal | Toggle maximizar consola |
| `:w` | normal | Guardar |
| `:run` | normal | Ejecutar |
| `:stop` | normal | Detener |

## Cache

Los builds se cachean en `/tmp/learn-systems/`:

- **Rust**: `CARGO_HOME` y `CARGO_TARGET_DIR` compartidos — las dependencias se compilan una sola vez
- **Go**: `GOMODCACHE` compartido
- **Node**: cache npm compartida + skip install si package.json no cambio

## Plataforma

Solo Linux (Fedora 39+, Debian 12+). No soporta macOS ni Windows.

## Licencia

Uso personal.
