# Skills de LearnSystems

Índice de guías para **autoría de material** y **edición del código** de la app. Están pensadas para uso personal de aprendizaje: el sistema puede evolucionar; cada skill intenta ser autosuficiente y señala cuándo leer otro.

**Versión del proyecto documentada:** **1.0** (coincide con `README.md` y `package.json` en la raíz del repo).

| Skill | Archivo | Contenido principal |
|-------|---------|---------------------|
| **Repo** | [learnsystems-repo-editing/SKILL.md](learnsystems-repo-editing/SKILL.md) | Arquitectura Vite+Express, APIs (`/run`, `/clean`, …), runners (incl. **Docker** / **Compose**, pre-pull opcional), `GET /api/health` (toolchains + **compose**), `localStorage` + `snapshotHash`, sidebar (expand vs carga), ejemplo activo, `writeVirtualFiles`, extensión. |
| **Ejemplos** | [learnsystems-example-authoring/SKILL.md](learnsystems-example-authoring/SKILL.md) | `.md` ejecutables, frontmatter, virtual files, rutas/`..`, guardado en navegador, `entry` por lenguaje (Go+`go.mod`), paquetes locales, ejercicios, `/api/create`, galería, resaltado en árbol, **Make/CMake** y **Clean tmp** (`/api/clean`, `buildCleanDetect.js`), **`language: docker`** (Dockerfile y **Compose**). |
| **Teoría** | [learnsystems-theory-authoring/SKILL.md](learnsystems-theory-authoring/SKILL.md) | `main.md`, embeds `[[exercise:...]]`, orden de nombres `exNN-*.md`, ejemplo activo en sidebar, topics. |
| **Bases de datos** | [learnsystems-database-authoring/SKILL.md](learnsystems-database-authoring/SKILL.md) | Docker, ciclo de vida de la DB, `db-templates`, inspector, snapshot de guardado igual que otros ejemplos, troubleshooting. |

**Orden sugerido** si empiezas desde cero: Teoría → Ejemplos → Bases de datos → Repo (cuando toques código).

La documentación humana amplia sigue en `GUIA_LEARN_SYSTEMS.md` y `README.md` en la raíz del repositorio.
