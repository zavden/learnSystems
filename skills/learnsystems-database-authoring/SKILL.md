---
name: learnsystems-database-authoring
description: >-
  Bases de datos en LearnSystems: Docker, ciclo de vida de la DB por run, frontmatter,
  db-templates, inspector SQL, guardado en navegador (misma política snapshot que otros ejemplos),
  endpoints, troubleshooting y creación desde la app.
---

# Skill: LearnSystems Database Authoring

Guía para **ejemplos que usan PostgreSQL o MySQL** desde Node (u otros lenguajes con drivers) mientras aprendes SQL y conexiones reales.

**Versión de referencia del proyecto:** **1.0** (mismo motor Docker/Podman que el runner `language: docker` y Compose en health).

El diseño es **consciente**: los contenedores son largos; cada **ejecución** del ejemplo puede crear una base **dedicada** con nombre `learn_<hash>` para no pisar datos entre runs. Si el run **falla** después de crear la DB, el servidor intenta **eliminar** esa base para no dejar basura. Si el run **termina bien**, la base **no se borra** automáticamente para que puedas usar el **DatabaseInspector** (tab **DB** en la consola) con la misma instancia.

**Importante**: revisa `server.js` y `src/utils/runner/databaseManager.js` si el comportamiento cambia; este documento describe la intención y el flujo típico.

## Prerrequisitos

1. **Docker** con **Compose v2** (`docker compose`).
2. En la raíz del repo:

   ```bash
   docker compose up -d
   ```

3. PostgreSQL escuchando en `127.0.0.1:5433`, MySQL en `127.0.0.1:3307` (mapeo de `docker-compose.yml`).

Sin contenedores, los runs con `database:` fallan con mensaje de error claro desde el backend.

## Creación desde la app (flujo guiado)

1. Clic derecho en un **topic** del sidebar.
2. **Nuevo ejemplo (base de datos)**.
3. Campos:
   - **Nombre** del archivo (`exNN-slug.md`).
   - **Descripción corta** (frontmatter `example_description`).
   - **Motor**: PostgreSQL o MySQL.
   - **Plantilla de datos**: `employees`, `ecommerce` o `blog` (debe existir en `db-templates/postgres/<nombre>/` y `db-templates/mysql/<nombre>/`).
4. La función `buildDatabaseExampleMarkdown()` en `src/config/exampleTemplates.js` genera un `.md` **Node multi-file** (`package.json` + `index.js`) con dependencias `pg` o `mysql2`.

Este flujo no sustituye el aprendizaje manual del frontmatter: te da un **punto de partida** editable.

## Arquitectura de datos

| Concepto | Descripción |
|----------|-------------|
| Contenedores | Imágenes `postgres:16-alpine` y `mysql:8` en red `learn-systems-net` (ver `docker-compose.yml`). |
| Credenciales fijas en los contenedores | Usuario `learn` / password `learn` (root MySQL distinto en compose; solo para admin). |
| `db-templates/` | Por motor y nombre: `schema.sql` + `seed.sql` reutilizables. |
| Base por run | `CREATE DATABASE learn_<hash>` (nombre expuesto al cliente como `DB_NAME` en el env del proceso). |
| Limpieza de huérfanos | Antes de un nuevo run con `database:`, se llama a `cleanupOrphanDatabases()` para eliminar bases `learn_*` antiguas (según implementación en `databaseManager.js`). |
| Tras fallo del programa | Si hubo error en el run **después** de crear la DB y **no** es `db_persistent`, se intenta `teardownDatabase` en el path de error (ver `server.js` catch). |
| Tras éxito del programa | **No** se hace teardown inmediato: la DB sigue viva para inspección en la tab **DB**. |

### `db_persistent`

Si en el frontmatter pones `db_persistent: true`, el servidor **no** debe destruir la base en el camino de error asociado a esa política (comprueba el código actual). Úsalo solo si entiendes el coste en disco.

## Frontmatter obligatorio y opcional

```yaml
database: postgres       # o 'mysql' — activa toda la pipeline
db_schema: employees     # nombre de carpeta bajo db-templates/<motor>/
db_seed: true            # si false, solo schema (sin seed)
db_persistent: false     # no dropear en ciertos fallos (ver código)
db_init_sql: |           # SQL extra tras schema/seed (opcional)
  INSERT INTO ...
```

- Sin `database:` el ejemplo es un programa normal **sin** DB dedicada.
- `db_schema` puede omitirse si quieres una DB vacía (poco habitual para didáctica).

## Variables de entorno inyectadas en el proceso

El runner pasa al hijo (tu `node`, `go run`, etc.):

| Variable | Contenido típico |
|----------|------------------|
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `5433` (Postgres) o `3307` (MySQL) |
| `DB_USER` | `learn` |
| `DB_PASS` | `learn` |
| `DB_NAME` | Nombre de la base **`learn_<hash>`** creada para este run |
| `DB_URL` | URL de conexión con usuario, contraseña, host, puerto y **nombre de base** |

**Buena práctica**: en Node usa `pg` con objeto de configuración o `mysql2/promise` con `createConnection`/`createPool` leyendo estas variables. No hardcodees la base `learn` del contenedor por defecto — el nombre real es `DB_NAME`.

## Plantillas incluidas (`db-templates/`)

Cada carpeta `<nombre>` debe existir **en ambos** motores si quieres que el mismo ejemplo funcione con `database: postgres` o `mysql` cambiando solo el frontmatter.

| Nombre | Contenido aproximado |
|--------|----------------------|
| `employees` | Departamentos y empleados (consultas típicas JOIN/agregación). |
| `ecommerce` | Clientes, productos, pedidos, líneas de pedido. |
| `blog` | Usuarios, posts, etiquetas, comentarios. |

**Diferencias dialecto** al crear plantillas nuevas:

- PostgreSQL: `SERIAL`, `NUMERIC`, comillas tipográficas en identificadores con `"`.
- MySQL: `AUTO_INCREMENT`, `DECIMAL`, tipos y comillas distintos.

Mantén **el mismo nombre de tablas y columnas** entre `postgres/` y `mysql/` cuando el mismo ejemplo deba correr en ambos.

## Crear una plantilla nueva (manual)

1. Crear `db-templates/postgres/<nombre>/schema.sql` y `seed.sql`.
2. Crear `db-templates/mysql/<nombre>/schema.sql` y `seed.sql` equivalentes.
3. Probar con un ejemplo mínimo Node que haga un `SELECT` simple.
4. Opcional: añadir `<nombre>` a la lista del `CreateDialog` en `openDatabaseExample` (`create-db-schema` opciones) y a `buildDatabaseExampleMarkdown` (consultas de ejemplo en `_sampleSqlForSchema`).

## DatabaseInspector (tab **DB**)

Tras un run exitoso con `database:`:

- Lista de tablas de la base `DB_NAME` actual.
- Clic en tabla → columnas y tipos.
- **Query SQL** ad-hoc: solo sentencias permitidas por el servidor (típicamente `SELECT` / `WITH` / `EXPLAIN` — ver validación en `server.js`).

Si la base fue eliminada (p. ej. reinicio agresivo, error de cleanup), el inspector mostrará error: vuelve a ejecutar el ejemplo.

## Endpoints del backend (referencia)

| Ruta | método | Uso |
|------|--------|-----|
| `/api/db/health` | GET | Comprobar si los contenedores responden. |
| `/api/db/templates` | GET | Listar templates disponibles (si está implementado). |
| `/api/db/inspect` | POST `{ engine, dbName }` | Tablas y columnas. |
| `/api/db/query` | POST `{ engine, dbName, sql }` | Ejecutar SQL de solo lectura en el inspector. |

El cliente usa `api` en `src/utils/api.js` — rutas relativas a `/api`.

## Otros lenguajes (Go, etc.)

- **Go + Postgres**: usar `DB_URL` con `pgx` o similar (`os.Getenv("DB_URL")`).
- **Node**: `pg` o `mysql2/promise` como en los ejemplos generados.

Dependencias: añade en `package.json` del ejemplo virtual **multi-file** o instala en el entorno del runner según cómo esté montado `npm install` en el runner.

## Guardado en el navegador (igual que otros ejemplos)

Los ejemplos con `database:` suelen ser **Node multi-file** (`package.json` + `index.js`, etc.). El comportamiento de **Ctrl+S** / **Run** y la invalidación por **`snapshotHash`** cuando el `.md` cambia en disco es el **mismo** que para cualquier ejemplo (ver skill **learnsystems-example-authoring**, sección *Guardado en el navegador*). La clave de `localStorage` sigue el prefijo `learn-systems:exercise:<ruta>` aunque el ejemplo no sea un “ejercicio” con panel de enunciado.

## Troubleshooting

| Síntoma | Qué revisar |
|---------|-------------|
| `connection refused` | `docker compose ps`, puertos 5433/3307, firewall local. |
| `database "learn_..." does not exist` | Ejecutaste de nuevo el ejemplo o hiciste un teardown; vuelve a Run. |
| Error de sintaxis SQL en una plantilla | `schema.sql`/`seed.sql` para el motor correcto. |
| Inspector vacío | Run terminó bien pero `dbInfo` no llegó al cliente — revisar respuesta SSE `done` y `DatabaseInspector.setDatabase`. |

## Reglas resumidas

1. Levantar **Docker** antes de usar ejemplos con `database:`.
2. Usar `db_schema` y plantillas en `db-templates/` para contenido reproducible.
3. No depender del nombre de la base `learn` del contenedor por defecto — usa **`DB_NAME`** del run.
4. Respetar las restricciones del inspector SQL en el servidor.
5. Si cambias la política de teardown en `server.js`, **actualiza este skill**.
