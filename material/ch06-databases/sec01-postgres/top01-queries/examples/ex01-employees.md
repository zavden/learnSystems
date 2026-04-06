---
language: node
mode: multi-file
entry: index.js
database: postgres
db_schema: employees
db_seed: true
example_description: "Consulta basica SELECT con filtros"
example_stage: minimal
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "pg-employees",
  "type": "module",
  "dependencies": {
    "pg": "^8.11.0"
  }
}
```

## @file index.js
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

// Top 5 empleados por salario
const { rows } = await client.query(
  'SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 5'
);

console.log('Top 5 empleados por salario:');
for (const row of rows) {
  console.log(`  ${row.name}: $${Number(row.salary).toLocaleString()}`);
}

// Contar empleados por departamento
const { rows: deptCounts } = await client.query(`
  SELECT d.name AS department, COUNT(*) AS total
  FROM employees e
  JOIN departments d ON e.department_id = d.id
  GROUP BY d.name
  ORDER BY total DESC
`);

console.log('\nEmpleados por departamento:');
for (const row of deptCounts) {
  console.log(`  ${row.department}: ${row.total}`);
}

await client.end();
```
