---
language: node
mode: multi-file
entry: index.js
database: postgres
db_schema: ecommerce
db_seed: true
example_description: "JOINs entre multiples tablas"
example_stage: intermediate
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "pg-joins",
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

// Ordenes con detalle de cliente y productos
const { rows } = await client.query(`
  SELECT
    c.name AS customer,
    o.status,
    p.name AS product,
    oi.quantity,
    oi.unit_price,
    (oi.quantity * oi.unit_price) AS subtotal
  FROM orders o
  JOIN customers c ON o.customer_id = c.id
  JOIN order_items oi ON oi.order_id = o.id
  JOIN products p ON oi.product_id = p.id
  ORDER BY o.id, p.name
`);

console.log('Detalle de ordenes:');
let currentOrder = null;
for (const row of rows) {
  if (row.customer !== currentOrder) {
    currentOrder = row.customer;
    console.log(`\n${row.customer} (${row.status}):`);
  }
  console.log(`  ${row.product} x${row.quantity} @ $${row.unit_price} = $${row.subtotal}`);
}

await client.end();
```
