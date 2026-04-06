# LearnSystems

**Versión 0.4.0**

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

### Docker (opcional, para ejemplos con bases de datos)

Para los ejemplos que usan PostgreSQL o MySQL en el frontmatter (`database:`) hace falta **Docker** con el plugin **Compose** (v2: comando `docker compose`).

```bash
# Fedora (Engine + plugin Compose v2: comando `docker compose`)
sudo dnf install -y docker docker-compose-plugin

# Debian / Ubuntu (paquete `docker-compose-v2` o equivalente con `docker compose`)
sudo apt install -y docker.io docker-compose-v2
```

Tras instalar, habilita y arranca el servicio si hace falta:

```bash
sudo systemctl enable --now docker
```

## Instalacion

```bash
git clone <repo-url> learn-systems
cd learn-systems
npm install
```

## Docker: bases de datos (PostgreSQL y MySQL)

El archivo `docker-compose.yml` levanta dos contenedores en la red `learn-systems-net` con datos persistentes en volúmenes nombrados.

| Servicio   | Imagen              | Puerto en el host | Usuario / contraseña | Base por defecto |
|------------|---------------------|-------------------|----------------------|------------------|
| PostgreSQL | `postgres:16-alpine` | **5433** → 5432 en el contenedor | `learn` / `learn` | `learn` |
| MySQL      | `mysql:8`           | **3307** → 3306 en el contenedor | `learn` / `learn` (root: `rootlearn`) | `learn` |

Los puertos escuchan solo en **127.0.0.1** (no en toda la interfaz de red).

### Arrancar los contenedores

Desde la raíz del repositorio:

```bash
cd learn-systems
docker compose up -d
```

Comprueba que estén sanos:

```bash
docker compose ps
```

Los healthchecks de `docker-compose.yml` esperan a que las bases respondan antes de marcar los servicios como listos.

### Apagar sin borrar datos

Detiene los contenedores pero **conserva** los volúmenes (`learn-pg-data`, `learn-mysql-data`):

```bash
docker compose stop
```

O equivalente:

```bash
docker compose down
```

`down` elimina los contenedores y la red creada por Compose, pero **no** los volúmenes nombrados salvo que pidas borrarlos.

### Apagar y borrar todos los datos de las bases

Elimina contenedores, red **y volúmenes** (siguiente arranque = bases vacías):

```bash
docker compose down -v
```

### Proceso completo: app + Docker

1. **Levantar bases de datos** (solo si vas a usar ejemplos con `database:` en el frontmatter):

   ```bash
   cd learn-systems
   docker compose up -d
   ```

2. **Arrancar LearnSystems** (en otra terminal o después):

   ```bash
   cd learn-systems
   npm run dev
   ```

3. Abre `http://localhost:5173` en el navegador.

**Para cerrar todo:**

1. En la terminal donde corre `npm run dev`, pulsa **Ctrl+C** para detener Vite y el servidor Express.
2. Apaga Docker cuando ya no necesites las bases:

   ```bash
   cd learn-systems
   docker compose down
   ```

Si solo quieres liberar CPU pero conservar los datos, `docker compose stop` tambien sirve; para un reset total de datos usa `docker compose down -v` como arriba.

## Uso

```bash
npm run dev
```

Abre `http://localhost:5173` en el navegador.

- **Vite** sirve el frontend en el puerto 5173
- **Express** sirve la API en el puerto 3000 (proxy automatico via Vite)

Sin Docker, el resto de la app funciona con C, Rust, Go y Node; los ejemplos que requieren Postgres/MySQL fallaran hasta que levantes `docker compose up -d`.

## Crear ejemplos desde la app (sidebar)

En todos los casos se escribe un `.md` en `material/.../examples/` mediante `POST /api/create`.

### Nuevo ejemplo (Go, C, Rust, Node, TypeScript, …)

No requiere Docker.

1. Clic derecho en un **topic** del sidebar (la carpeta que agrupa `main.md` + `examples/`).
2. **Nuevo ejemplo**.
3. **Nombre** y **plantilla** (single o multi-archivo).
4. Se crea `exNN-nombre-slug.md`. En la lista de plantillas aparece la categoria **Make / CMake** (`language: make` o `language: cmake`, multi-file). En el servidor deben existir `make` y `cmake` en el `PATH` (el health check `/api/health` los lista).

### Nuevo ejercicio

No requiere Docker. Flujo distinto de **Nuevo ejemplo**: genera `exercise: true`, instrucciones, pistas y codigo inicial para el panel de ejercicios.

1. Clic derecho en el **topic** → **Nuevo ejercicio**.
2. **Nombre del archivo**, **titulo**, **instrucciones**, **pistas** (opcional), **archivos bloqueados** (opcional), **plantilla** (Go, C, Rust, Node, TypeScript).
3. Opcional: **Anadir `[[exercise:...]]` al final de main.md** (si existe `main.md`).
4. **Crear** → `buildExerciseMarkdown` en `src/config/exampleTemplates.js` (plantillas `exercise-*`). Detalle del frontmatter: `skills/learnsystems-example-authoring/SKILL.md` o `GUIA_LEARN_SYSTEMS.md`.

### Nuevo ejemplo con base de datos

**Requiere** contenedores en marcha: `docker compose up -d` (PostgreSQL en `127.0.0.1:5433`, MySQL en `127.0.0.1:3307`). Ver la seccion **Docker** mas arriba.

1. Clic derecho en el **topic** → **Nuevo ejemplo (base de datos)**.
2. **Nombre del ejemplo**, **descripcion corta** (frontmatter / galeria), **motor** (PostgreSQL o MySQL), **plantilla de datos** (`employees`, `ecommerce` o `blog`; debe existir en `db-templates/postgres/<nombre>/` y `db-templates/mysql/<nombre>/`).
3. **Crear** → se genera un ejemplo **Node.js multi-file** con `database:`, `db_schema:`, `db_seed: true`, `package.json` (`pg` o `mysql2`) e `index.js` con una consulta de ejemplo. El generador es `buildDatabaseExampleMarkdown()` en `src/config/exampleTemplates.js`. Mas detalle: `skills/learnsystems-database-authoring/SKILL.md`.

## Archivos virtuales y subdirectorios (multi-file)

Un ejemplo `.md` puede describir **varios archivos de codigo** que no existen en disco dentro del repo: solo viven en el Markdown. El parser (`src/utils/markdown/parsers.js`) los convierte en una lista de **virtual files** `{ path, lang, role, code }`. En el servidor, `writeVirtualFiles` (`server.js`) usa `path.join(directorioDelRun, file.path)` y escribe cada archivo en el **directorio de trabajo temporal** del ejemplo (`/tmp/learn-systems/<hash>/`).

**Subcarpetas solo con el nombre:** basta con que la ruta en `## @file` lleve barras, por ejemplo `src/main.ts`, `internal/foo/bar.go` o `pkg/greet/greet.go`. No hace falta declarar carpetas vacias: `fs.mkdir(..., { recursive: true })` crea toda la jerarquia antes de escribir el fichero.

**Segmentos `..` en la ruta:** Node **normaliza** la ruta como en un filesystem. Asi, `src/lib/../config.json` equivale a `src/config.json`, y `a/b/../../raiz.txt` a `raiz.txt` en la raiz del proyecto virtual. En cambio, una ruta cuyo resultado normalizado **sube por encima** del directorio del run (por ejemplo un `## @file` que empiece por `../` o que tras los `..` quede fuera del hash) puede acabar escribiendo **al lado** del directorio del ejemplo (por ejemplo bajo `/tmp/learn-systems/`, no dentro del hash). Eso no es el modelo recomendado para “colocar un archivo en el padre del proyecto”; para archivos en la raiz del arbol virtual usa un nombre sin prefijo (`config.json`) o una ruta sin escapar del directorio del run.

### Sintaxis en el Markdown

- **`mode: multi-file`** en el frontmatter (opcional si el cuerpo ya contiene marcadores `## @file`, porque el parser tambien detecta multi-file sin `mode`).
- Por cada archivo virtual, en orden:
  - **`## @file ruta/relativa/al/archivo`** — la ruta es la clave: barras `/` definen la jerarquia dentro del temp dir (equivalente a un arbol de proyecto).
  - Opcional: **`## @lang identificador`** — lenguaje del bloque (coincide con el rotulo del fence ``` o refina el resaltado).
  - Opcional: **`## @role rol`** — por ejemplo `entry` para marcar el punto de entrada en Node/TS (ver mas abajo).
  - Un **bloque fenced** (``` … ```) con el contenido del archivo.

Los archivos se escriben tal cual; el **hash del conjunto** (contenido de todos los paths) determina la carpeta temporal, asi que al cambiar cualquier archivo se obtiene otro directorio limpio.

### Comportamiento por lenguaje (runner)

Los runners soportados en `server.js` / `buildSystemRunner.js` son **Go, C, Rust, Node/JavaScript/TypeScript, Make y CMake**. Todos reciben el mismo modelo de `virtualFiles`; la diferencia es **como** se compila o se elige el binario/entrada.

#### Go (`language: go`)

- Se escriben **todas** las rutas virtuales en el temp dir (por ejemplo `go.mod`, `pkg/util.go`, `cmd/main.go`).
- Si existe un archivo **`go.mod`**, el servidor ejecuta `go mod tidy` y luego **`go run ./...`** (modulo modulo), salvo que ajustes `args` en el frontmatter.
- Sin `go.mod`, el comportamiento por defecto es **`go run`** sobre el archivo indicado en **`entry`** del frontmatter, o **`main.go`** si no se define.
- Las rutas deben reflejar un layout que `go` entienda (por ejemplo `main.go` en la raiz del temp o paquetes bajo subdirectorios segun el `module` en `go.mod`).

#### C (`language: c`)

- Todos los virtual files se escriben en disco (cabeceras en `include/`, fuentes en `src/`, etc.).
- Si **no** defines **`build`** en el frontmatter, la linea de compilacion por defecto concatena **solo los archivos cuyo `lang` es exactamente `c`** (`virtualFiles.filter(f => f.lang === 'c')`). Conviene poner **`## @lang c`** en cada fuente que deba compilarse con `gcc`; otros archivos (`.h`, scripts, etc.) pueden usar otro `lang` o quedar fuera del autobuild.
- Puedes sustituir toda la logica con **`build: comando`** (shell en el directorio temporal) para proyectos con subdirectorios mas complejos.
- **`cflags`**, **`libraries`** (separados por `|`, se convierten en `-lnombre`) y el binario de salida **`program`** en la raiz del temp son los valores por defecto del autobuild.

#### Rust (`language: rust`)

- Se escriben todos los archivos; un proyecto tipico incluye **`Cargo.toml`** y fuentes bajo `src/`.
- Si existe **`Cargo.toml`**, el runner usa **`cargo build`** (opcion **`release: true`** para `--release`), localiza el nombre del binario en el manifest y ejecuta el ejecutable en el target dir compartido (`CARGO_TARGET_DIR` bajo `/tmp/learn-systems`).
- **Sin** `Cargo.toml`, compila un unico **`main.rs`** en la raiz con `rustc` (modo legacy de un solo archivo).
- Los subdirectorios virtuales deben coincidir con la estructura que espera Cargo (`src/main.rs`, `src/lib.rs`, modulos en `src/...`).

#### Node.js, JavaScript y TypeScript (`language: node` | `javascript` | `typescript`)

- Todos los virtual files se copian al temp dir; `package.json` en la raiz dispara **`npm install`** (o **`pnpm`** si `package_manager: pnpm`) cuando el contenido cambia.
- **Punto de entrada** (orden de precedencia):
  1. **`entry`** en el frontmatter (ruta relativa al temp).
  2. Un virtual file con **`## @role entry`**.
  3. Si solo hay **un** archivo virtual, se usa ese path.
  4. Si no, por defecto **`index.js`** o **`index.ts`** segun TypeScript.
- TypeScript se ejecuta con **`tsx`** (CLI `npx --yes tsx <entry>`) cuando el ejemplo es TS o `typescript: true` / entrada `.ts`.
- Variables de entorno opcionales: **`env`** con pares `CLAVE=valor` separados por `|` en el frontmatter.

Los ejemplos **con base de datos** (`database:` en el frontmatter) suelen ser multi-file Node con `package.json` + `index.js` y dependencias `pg`/`mysql2`; el servidor inyecta credenciales en el entorno del proceso; no cambia la regla de rutas virtuales.

#### Make (`language: make`)

- **Exige** multi-file: al menos un `Makefile` y las fuentes referenciadas.
- Tras escribir el arbol virtual, ejecuta **`make`** con **`make_flags`** (por defecto `-j4`) y opcionalmente **`make_target`**.
- El binario a ejecutar se indica con **`entry`** (por defecto el nombre **`hello`**). La ruta puede ser relativa al temp (p. ej. `build/prog` o `./prog`).

#### CMake (`language: cmake`)

- **Exige** multi-file: `CMakeLists.txt` + fuentes en las rutas que declare el proyecto.
- Fases: **`cmake -S . -B <buildDir>`** ( **`cmake_build_dir`**, por defecto `build`), luego **`cmake --build`**.
- **`entry`** en el frontmatter debe apuntar al ejecutable generado (por defecto **`build/hello`**). Si el binario no existe, el servidor muestra un mensaje orientando a ajustar `entry`.

### Detalles transversales

- **Ejercicios** (`exercise: true`): **`exercise_locked_files`** lista rutas de virtual files que el editor no deja editar; las rutas son las mismas que en `## @file`.
- **Soluciones**: puede cargarse otro ejemplo `.md` referenciado (`exercise_solution_example`) o subconjuntos de virtual files (`exercise_solution_files`); las rutas coinciden con `path` de cada virtual file.
- **Seguridad**: no hay escritura en `material/` al ejecutar; solo en el temp. Evita rutas que, una vez normalizadas, salgan del directorio del run (ver arriba).

Mas ejemplos y convenciones de autor: `skills/learnsystems-example-authoring/SKILL.md` y `GUIA_LEARN_SYSTEMS.md`.

## Estructura del proyecto

```
learn-systems/
├── server.js              # Backend Express: runners, SSE, API
├── docker-compose.yml     # PostgreSQL + MySQL locales (opcional)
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
