# LearnSystems

**Versión 1.0.0**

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
- Consola redimensionable y posicionable (derecha/abajo); para ejemplos **Make** / **CMake** con objetivo de limpieza, boton **Clean tmp** (`make clean` / `cmake --build … --target clean` en el directorio temporal del ejemplo)
- Ejemplos **`language: docker`** con **Dockerfile** o **Compose** (fichero compose en virtual files, servicio configurable); red **`learn-systems-net`**; pre-pull opcional de imagenes base al arrancar el servidor (**`LEARN_SYSTEMS_DOCKER_PULL_IMAGES`**)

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

## Sidebar: arbol de material

El servidor construye el arbol con `GET /api/tree` leyendo solo carpetas que coinciden con `chNN-*`, `secNN-*` y `topNN-*` (ver `buildTree` en `server.js`). La jerarquia obligatoria es **capitulo → seccion → topic**; dentro de cada topic van `main.md` y `examples/`.

- **Topic con ejemplos**: un clic en el **nombre del topic** (o el contador) **expande o colapsa** la lista de `.md`; **no** carga la galeria ni el panel de teoria. Para trabajar con un ejemplo, abre una fila concreta bajo ese topic (se carga el editor y la consola).
- **Topic solo teoria** (sin archivos en `examples/`): un clic en la fila carga teoria/galeria vacia segun el flujo de `main.js`.
- **Flecha** junto al topic con ejemplos: igual que el clic en la fila, solo expande/colapsa (el manejador de la flecha usa `stopPropagation`).

Para ver la **galeria** o **Teoria** de un topic con ejemplos, usa los botones **Galeria** / **Teoria** tras haber cargado un ejemplo de ese topic, o abre un ejemplo y cambia de panel segun necesites.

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
- **Limpieza en consola**: si el Makefile declara un objetivo de regla **`clean:`** (linea que cumple `^\s*clean\s*:` en el archivo llamado `Makefile`, `makefile` o `GNUmakefile`), en la cabecera de la consola aparece el boton **Clean tmp**. Ejecuta **`make clean`** en el mismo directorio temporal que un **Run** (mismo hash de virtual files). Deteccion en cliente: `src/utils/buildCleanDetect.js`; servidor: `cleanMake` en `src/utils/runner/buildSystemRunner.js` y `POST /api/clean`.

#### CMake (`language: cmake`)

- **Exige** multi-file: `CMakeLists.txt` + fuentes en las rutas que declare el proyecto.
- Fases: **`cmake -S . -B <buildDir>`** ( **`cmake_build_dir`**, por defecto `build`), luego **`cmake --build`**.
- **`entry`** en el frontmatter debe apuntar al ejecutable generado (por defecto **`build/hello`**). Si el binario no existe, el servidor muestra un mensaje orientando a ajustar `entry`.
- **Limpieza en consola**: para ejemplos CMake el boton **Clean tmp** esta **siempre** disponible (CMake define el target **`clean`** tras configurar). El servidor ejecuta **`cmake --build <cmake_build_dir> --target clean`**. Si aun no existe el directorio de build (no has ejecutado el ejemplo al menos una vez), la API devuelve salida de error explicando que hay que generar el build antes.

#### Docker (`language: docker`)

**Requisitos y flujo**

- **Exige** multi-file: al menos un **`Dockerfile`** (ruta por defecto **`docker_file: Dockerfile`**), salvo que actives el flujo **Compose** (abajo), donde el build lo define el propio compose.
- El servidor usa el mismo CLI que para las bases de datos (**`docker`** o **`podman`**, lo primero disponible en `PATH`). Los comandos de esta seccion se escriben como **`docker`**; con Podman son equivalentes (`podman build`, `podman run`, `podman image prune`, etc.).
- Fases: creacion idempotente de la red **`learn-systems-net`** (o el nombre en **`LEARN_SYSTEMS_DOCKER_NETWORK`**), **`docker build -t learn-systems/ex:<hash> ...`**, luego **`docker run --rm --network=...`** (sin publicar puertos al host por defecto).
- **`docker_build_timeout_ms`**: tiempo maximo del **build** (por defecto 180 s o `LEARN_SYSTEMS_DOCKER_BUILD_TIMEOUT`); **`timeout_ms`**: tiempo del **`run`** del contenedor.
- **`docker_keep: true`**: no ejecuta **`docker rmi`** (Dockerfile) ni **`compose down --rmi local`** (Compose) al terminar (depuracion).
- **`args`**: argumentos extra pasados al final de **`docker run`** o de **`compose run`** (despues del nombre de servicio en Compose).
- **Compose (opcional)**: con **`docker_compose: true`** (o ruta al fichero, p. ej. **`compose.yaml`**) el runner usa **`docker compose`** o **`docker-compose`**: **`compose build`**, luego **`compose run --rm`** del servicio **`docker_compose_service`** (por defecto **`app`**). El fichero por defecto es **`docker-compose.yml`**; puedes fijar otro con **`docker_compose_file`**. En el YAML, enlaza el servicio a la red externa **`learn-systems-net`** (mismo nombre que la red del runner). **`GET /api/health`** incluye **`compose.ok`** si Compose esta disponible.
- **Pre-pull al arrancar (opcional)**: variable **`LEARN_SYSTEMS_DOCKER_PULL_IMAGES`**: lista de imagenes separadas por comas o espacios; tras abrir el puerto HTTP el servidor ejecuta **`pull`** en segundo plano (fallos no fatales). Sirve para calentar caches de **`FROM`** habituales.
- Plantilla **Docker — Alpine hola** en *Nuevo ejemplo*; material de ejemplo: `material/ch09-docker/sec01-dockerfile/top01-hello/` (incluye **`ex02-docker-compose`**). Referencia de Dockerfile: `docker-templates/hello-alpine/`.
- **CMD y shell**: si usas `CMD ["sh","-c","echo Hola (curso)"]`, el texto tras `-c` lo interpreta `sh` y los **parentesis** pueden disparar subshell (`unexpected "("`). Prefiere **`CMD ["echo", "Hola (curso)"]`** (forma exec sin shell) o entrecomilla bien dentro de `-c`.

**Disco, imagenes y contenedores (como se gestiona el espacio)**

El motor de contenedores almacena **capas** reutilizables; LearnSystems solo orquesta **build** y **run**. No sustituye el mantenimiento ocasional del almacenamiento local del motor.

| Recurso | Que hace LearnSystems | Que queda en disco despues |
|---------|------------------------|----------------------------|
| **Capas base** (`FROM alpine`, `FROM ubuntu`, …) | `docker build` **descarga** las capas si no estan en cache | **Se conservan** en la store del motor (compartidas entre muchos builds). **No** se borran al terminar un run. |
| **Imagen del ejemplo** (`learn-systems/ex:<hash>`) | Tras el run, **`docker rmi -f`** de esa etiqueta (salvo **`docker_keep: true`**) | La etiqueta **desaparece**; las capas que solo usaba esa imagen pueden quedar **dangling** hasta un `prune`. Las capas compartidas con `alpine` u otras imagenes **siguen** referenciadas. |
| **Contenedor** | **`docker run --rm`**: al terminar el proceso principal, el contenedor se **elimina** | No deberia quedar el contenedor de un run normal. Si el proceso queda colgado o matas el CLI a mano, puede quedar un contenedor; ver mas abajo. |
| **Red `learn-systems-net`** | Se crea una vez si no existe | **Persiste** (compartida con otros usos y con `docker compose` del curso). Casi no ocupa espacio. |

**Las imagenes base descargadas se mantienen** a proposito: el motor reutiliza esas capas en el siguiente `docker build` (mismo `FROM` = sin descargar de nuevo). El espacio total depende de cuantas bases distintas uses y de cuantos `FROM` distintos hayas acumulado en el tiempo.

**Borrar contenedores manualmente**

Con un run normal, **`--rm`** ya borra el contenedor al salir. Si algo falla de forma brusca o queda un contenedor sin terminar:

```bash
docker ps -a
docker rm -f <id_o_nombre>
```

Los nombres que usa el runner son del estilo **`ls-ex-<prefijo>`** (definido en `src/utils/runner/dockerRunner.js`). Con Podman: **`podman ps -a`** y **`podman rm -f`**.

**Liberar espacio en imagenes (sin tocar el proyecto LearnSystems)**

Orden de **menos a mas agresivo**; lee la ayuda de tu version (`docker system prune --help`) antes de usar `-a` o `--volumes`.

1. **Solo imagenes sin etiqueta (dangling)** — suele ser seguro tras muchos builds:

   ```bash
   docker image prune -f
   ```

2. **Todas las imagenes no usadas por un contenedor** (puede incluir bases que ya no referencias):

   ```bash
   docker image prune -a
   ```

3. **Limpieza amplia** del motor: contenedores parados, redes no usadas, imagenes no usadas, cache de build (segun version):

   ```bash
   docker system prune
   ```

4. **Muy agresivo** — incluye imagenes no usadas por contenedores; puede borrar bases que luego volveras a descargar en el siguiente `docker build`:

   ```bash
   docker system prune -a --volumes
   ```

   **`--volumes`** elimina **volúmenes** no usados; puede afectar a datos de otros proyectos (p. ej. Postgres en otros contenedores). Usalo solo si entiendes el impacto.

Con **Podman**: `podman image prune`, `podman system prune`, mismas ideas.

**Inspeccionar uso de disco (orientativo)**

```bash
docker system df
docker system df -v
```

**Resumen**

- Las **bases** (`alpine`, etc.) **siguen en cache**; es el comportamiento normal del motor.
- LearnSystems **quita la etiqueta** `learn-systems/ex:<hash>` despues del run (salvo `docker_keep`), no vacia por completo la cache de bases.
- Para **recuperar gigas** a largo plazo, usa **`prune`** cuando te convenga; no es obligatorio tras cada ejemplo.

### Detalles transversales

- **Ejercicios** (`exercise: true`): **`exercise_locked_files`** lista rutas de virtual files que el editor no deja editar; las rutas son las mismas que en `## @file`.
- **Soluciones**: puede cargarse otro ejemplo `.md` referenciado (`exercise_solution_example`) o subconjuntos de virtual files (`exercise_solution_files`); las rutas coinciden con `path` de cada virtual file.
- **Seguridad**: no hay escritura en `material/` al ejecutar; solo en el temp. Evita rutas que, una vez normalizadas, salgan del directorio del run (ver arriba).
- **API de limpieza**: `POST /api/clean` con el mismo cuerpo util que un run (`language`, `virtualFiles`, `cmake_build_dir`, `pkg_config`, `timeout_ms`, etc.). Respuesta JSON `{ code, stdout, stderr }` (no SSE). El cliente la invoca desde **Clean tmp** en la consola (`api.runClean` en `src/utils/api.js`).

Mas ejemplos y convenciones de autor: `skills/learnsystems-example-authoring/SKILL.md` y `GUIA_LEARN_SYSTEMS.md`.

### Fase 16 en `material/` (herramientas de terminal + enlace C)

El topic **`material/ch08-fase16/sec01-syllabus/top01-syllabus/`** agrupa la **tabla de referencia** (`main.md`: GDB, Valgrind, ASan, strace, cargo clippy/miri — uso en **terminal del sistema**, no en la app) y **7 ejemplos** ejecutables en LearnSystems:

| Ejemplo | Proposito |
|---------|-----------|
| `ex01-c-static-ar.md` | `ar` + `.a` con `build:` |
| `ex02-c-shared-so.md` | `.so` + `-ldemo` + `-rpath` |
| `ex03-c-dlopen.md` | `dlopen` / `dlsym` + `-ldl` |
| `ex04-cmake-shared.md` | CMake `SHARED` |
| `ex05-make-static-lib.md` | Makefile + `.a` (recetas con tabulador) |
| `ex06-go-timeout.md` / `ex07-c-sleep-timeout.md` | `timeout_ms: 20000` (proceso ~12 s; el defecto del servidor suele ser 10 s) |

**Como comprobar que todo funciona**

1. Arranca la app: `npm run dev` y abre el cliente (p. ej. `http://localhost:5173`).
2. En el sidebar, entra en **ch08-fase16** → **sec01-syllabus** → **top01-syllabus** y abre cada ejemplo **ex01…ex07**; pulsa **Ejecutar** y revisa la consola (codigo de salida 0).
3. **ex01–ex05**: salida breve inmediata (compilar + ejecutar). Si falla la compilacion, revisa que existan `gcc`, `ar`, `make`, `cmake` (health en consola del servidor o `gcc --version`).
4. **ex06 y ex07**: esperan **unos 12 segundos**; deben terminar con mensaje de exito. Si el proceso se corta antes, sube `timeout_ms` en el frontmatter o la variable de entorno **`LEARN_SYSTEMS_TIMEOUT`** en el proceso del servidor (milisegundos).
5. Abre **Teoria** en el mismo topic o el archivo `main.md` en el editor externo para leer la tabla de herramientas externas (GDB, Valgrind, etc.); esas ordenes se ejecutan **fuera** de LearnSystems.
6. Opcional: copia el arbol de un ejemplo a `/tmp`, ejecuta los mismos comandos `build` en una shell y compara con la salida de la app.

## Estructura del proyecto

```
learn-systems/
├── server.js              # Backend Express: runners, SSE, API
├── docker-compose.yml     # PostgreSQL + MySQL locales (opcional)
├── index.html             # Shell HTML
├── vite.config.js         # Vite + proxy
├── package.json
│
├── material/              # Contenido educativo (chapter / section / topic obligatorios)
│   ├── ch01-go-basics/
│   ├── ch02-c-basics/
│   ├── ch03-rust-basics/
│   ├── ch04-nodejs-basics/
│   ├── ch08-fase16/
│   │   └── sec01-syllabus/
│   │       └── top01-syllabus/   # Sin carpeta topNN el servidor no indexa main.md ni examples/
│   │           ├── main.md
│   │           └── examples/
│   │               └── ex01-....md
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

En cualquier capitulo nuevo, la ruta bajo `material/` debe ser **`ch…/sec…/top…/`** (tres niveles con prefijos `ch|sec|top`); ahi van `main.md` y `examples/`. Si `main.md` o `examples/` estan solo bajo una `sec…` sin carpeta `top…`, el servidor **no** los indexa.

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

## Cache y directorio temporal de cada ejemplo

Los runs escriben bajo **`/tmp/learn-systems/`** (o la ruta de **`LEARN_SYSTEMS_TMP`**). El subdirectorio por ejemplo es **`/tmp/learn-systems/<hash>/`**, donde `hash` depende del contenido de los virtual files (mismo criterio que `hashFiles` en `server.js`).

- **Rust**: `CARGO_HOME` y `CARGO_TARGET_DIR` compartidos — las dependencias se compilan una sola vez
- **Go**: `GOMODCACHE` compartido
- **Node**: cache npm compartida + skip install si package.json no cambio

**Artefactos de compilacion** (`.o`, `.a`, directorio `build/` de CMake, etc.) son archivos **reales** creados por `gcc`, `make`, `cmake`, etc. en ese temp; **no** son virtual files en el editor salvo que los declares en el `.md`. La app **no** borra todo el directorio al terminar cada run; pueden quedar restos entre ejecuciones. Para Make/CMake, usa el boton **Clean tmp** en la consola cuando el Makefile tenga `clean:` o, en CMake, tras haber generado el directorio de build (ver secciones Make/CMake mas arriba).

## Plataforma

Solo Linux (Fedora 39+, Debian 12+). No soporta macOS ni Windows.

## Licencia

Uso personal.
