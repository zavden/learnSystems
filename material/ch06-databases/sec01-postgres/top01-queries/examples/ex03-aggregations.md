---
language: node
mode: multi-file
entry: index.js
database: postgres
db_schema: blog
db_seed: true
example_description: "Agregaciones GROUP BY, COUNT, subqueries"
example_stage: intermediate
---

## @file package.json
## @lang json
## @role manifest

```json
{
  "name": "pg-aggregations",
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

// Posts publicados por autor
const { rows: authorStats } = await client.query(`
  SELECT
    u.username,
    COUNT(p.id) AS total_posts,
    COUNT(p.id) FILTER (WHERE p.published) AS published
  FROM users u
  LEFT JOIN posts p ON p.author_id = u.id
  GROUP BY u.username
  ORDER BY total_posts DESC
`);

console.log('Posts por autor:');
for (const r of authorStats) {
  console.log(`  ${r.username}: ${r.published} publicados / ${r.total_posts} total`);
}

// Posts con mas comentarios
const { rows: popular } = await client.query(`
  SELECT p.title, COUNT(c.id) AS comments
  FROM posts p
  LEFT JOIN comments c ON c.post_id = p.id
  WHERE p.published = TRUE
  GROUP BY p.id, p.title
  ORDER BY comments DESC
`);

console.log('\nPosts mas comentados:');
for (const r of popular) {
  console.log(`  "${r.title}" — ${r.comments} comentario(s)`);
}

// Tags mas usados (subquery)
const { rows: topTags } = await client.query(`
  SELECT t.name, COUNT(pt.post_id) AS usage
  FROM tags t
  JOIN post_tags pt ON pt.tag_id = t.id
  GROUP BY t.name
  ORDER BY usage DESC
`);

console.log('\nTags mas usados:');
for (const r of topTags) {
  console.log(`  #${r.name}: ${r.usage} post(s)`);
}

await client.end();
```
