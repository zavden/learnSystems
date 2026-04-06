# TODO — LearnSystems

Roadmap completo para construir LearnSystems desde cero.
Basado en la guia `GUIA_LEARN_SYSTEMS.md` y usando `learnWeb/` como referencia arquitectonica.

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
- [x] Rust multi-file con Cargo + cache `CARGO_HOME`
- [x] C multi-file con headers y `build:` custom
- [x] Node multi-file con `package.json` + cache npm

---

## Fases 3-5: Todos los lenguajes ✅

- [x] C: `gcc` single/multi, headers, libraries, cflags
- [x] Rust: `rustc` single, Cargo multi, release mode
- [x] Go: `go run` single, `go mod tidy` + multi
- [x] Node: `node`/`tsx`, package.json, pnpm support
- [x] Soporte CodeMirror: C, Rust, Go, JS/TS, Dockerfile, YAML, SQL, TOML, Shell

---

## Fase 6: Contenido y galeria ✅

- [x] `buildTree()` + `GET /api/tree` + Sidebar
- [x] Gallery con cards + stage badges
- [x] TheoryViewer con marked + highlight.js + exercise embeds
- [x] Contenido: 4 chapters, 8 topics, ~15 ejemplos incluyendo multi-file

---

## Fase 7: Ejercicios ✅

- [x] ExercisePanel con instrucciones + hints revelables
- [x] Locked files (read-only) con indicador visual
- [x] Solution files (tab revelable con estilo diferenciado)
- [x] Persistencia del ejercicio en localStorage + reset
- [x] Ejercicio de ejemplo Go (Stringer interface)

---

## Fase 8: Persistencia ✅

- [x] Favoritos: API backend + UI (estrella en toolbar + FavoritesDialog)
- [x] Pending: API backend + UI (reloj en toolbar + PendingDialog + show on startup)
- [x] Hidden chapters: API backend + UI (right-click en sidebar + toggle)
- [x] Session restore basico (localStorage)

---

## Fase 9: Editor avanzado y Vim ✅

- [x] Vim mode con `@replit/codemirror-vim` + toggle persistente
- [x] Vim motions: `gt`/`gT` para tabs, `:run`/`:stop`/`:next`/`:prev` ex commands
- [x] Diagnostics: parsers de errores para gcc, rustc, go, node
- [x] Auto-completado con snippets por lenguaje (C, Rust, Go, JS/TS)
- [x] `vim-shortcuts.yaml` configurable (shift + leader sections)

---

## Fase 10: Bases de datos

- [ ] **10.1** `docker-compose.yml` con postgres + mysql (puertos 5433, 3307)
- [ ] **10.2** `src/utils/runner/databaseManager.js`
- [ ] **10.3** Frontmatter `database`, `db_schema`, `db_seed` integrado en runners
- [ ] **10.4** Templates iniciales en `db-templates/`
- [ ] **10.5** Endpoints `/api/db/*`
- [ ] **10.6** `src/components/DatabaseInspector.js`

---

## Fase 11: Docker como topic

- [ ] **11.1** `src/utils/runner/dockerRunner.js`
- [ ] **11.2** Network aislada `learn-systems-net`
- [ ] **11.3** Soporte de Dockerfile y `docker-compose.yml`
- [ ] **11.4** Pre-pull de imagenes comunes al arrancar
- [ ] **11.5** Cleanup de imagenes despues de cada run
- [ ] **11.6** Templates en `docker-templates/`

---

## Fase 12: Polish

- [ ] **12.1** Embeds de ejercicios en theory (`[[exercise:ex01.md]]`)
- [ ] **12.2** Filtros en galeria (por stage, tag, importance)
- [ ] **12.3** Panels lado a lado (2+ archivos)
- [ ] **12.4** ANSI colors en consola
- [ ] **12.5** File operations en editor (crear, renombrar, borrar)
- [ ] **12.6** Live reload opcional (auto-run al guardar)

---

## Fase 13: Calidad

- [ ] **13.1** Tests con `node --test`
- [ ] **13.2** Health check completo al arrancar
- [ ] **13.3** Error messages amigables
- [ ] **13.4** Documentacion (FOR_AI.md, AGENTS.md, skills/)

---

## Notas

- **Plataforma**: solo Linux (Fedora 39+, Debian 12+)
- **Stack**: Vite + Express + CodeMirror 6 + JS vanilla
- **Async I/O**: `fs/promises` siempre, nunca `readFileSync`
- **Modules ES**: `type: module` en package.json
- **Bind a 127.0.0.1**: no exponer el servidor a la red
- **Referencia**: `learnWeb/` para decisiones de arquitectura
