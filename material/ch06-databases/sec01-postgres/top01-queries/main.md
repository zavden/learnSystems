# PostgreSQL: Consultas basicas

PostgreSQL es una base de datos relacional robusta y de codigo abierto.
En estos ejemplos usaremos el driver `pg` de Node.js para conectarnos.

## Conceptos clave

- **SELECT**: consultar datos de una o mas tablas
- **WHERE**: filtrar filas por condicion
- **JOIN**: combinar filas de multiples tablas
- **ORDER BY**: ordenar resultados
- **GROUP BY**: agrupar y agregar datos
- **LIMIT/OFFSET**: paginacion de resultados

## Configuracion automatica

LearnSystems prepara la base de datos automaticamente cuando el ejemplo tiene `database: postgres` en el frontmatter:

1. Crea una DB fresca con nombre basado en hash
2. Carga el schema y datos semilla desde `db-templates/`
3. Inyecta variables de entorno: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `DB_URL`
4. Ejecuta tu codigo
5. Elimina la DB al terminar (salvo `db_persistent: true`)

## Ejemplos

[[exercise:ex01-employees.md]]
[[exercise:ex02-joins.md]]
[[exercise:ex03-aggregations.md]]
