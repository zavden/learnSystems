import pg from 'pg';
import mysql from 'mysql2/promise';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { execSync } from 'node:child_process';
import { promisify } from 'node:util';
import { exec } from 'node:child_process';

const execAsync = promisify(exec);
const TEMPLATES_DIR = path.join(import.meta.dirname, '../../../db-templates');

const PG_HOST = '127.0.0.1';
const PG_PORT = 5433;
const PG_USER = 'learn';
const PG_PASS = 'learn';
const PG_DB = 'learn';

const MY_HOST = '127.0.0.1';
const MY_PORT = 3307;
const MY_USER = 'learn';
const MY_PASS = 'learn';

function dbName(hash) {
  return `learn_${hash.slice(0, 12)}`;
}

async function loadTemplate(engine, schemaName) {
  if (!schemaName) return { schema: null, seed: null };
  const dir = path.join(TEMPLATES_DIR, engine, schemaName);
  const schema = await fs.readFile(path.join(dir, 'schema.sql'), 'utf8').catch(() => null);
  const seed = await fs.readFile(path.join(dir, 'seed.sql'), 'utf8').catch(() => null);
  return { schema, seed };
}

// ── PostgreSQL ──

async function setupPostgres(example, hash) {
  const name = dbName(hash);

  const admin = new pg.Client({
    host: PG_HOST, port: PG_PORT,
    user: PG_USER, password: PG_PASS,
    database: PG_DB,
  });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${name}"`);
    await admin.query(`CREATE DATABASE "${name}"`);
  } finally {
    await admin.end();
  }

  const userClient = new pg.Client({
    host: PG_HOST, port: PG_PORT,
    user: PG_USER, password: PG_PASS,
    database: name,
  });
  await userClient.connect();
  try {
    const { schema, seed } = await loadTemplate('postgres', example.db_schema);
    if (schema) await userClient.query(schema);
    if (seed && example.db_seed !== 'false' && example.db_seed !== false) {
      await userClient.query(seed);
    }
    if (example.db_init_sql) await userClient.query(example.db_init_sql);
  } finally {
    await userClient.end();
  }

  return {
    DB_HOST: PG_HOST,
    DB_PORT: String(PG_PORT),
    DB_USER: PG_USER,
    DB_PASS: PG_PASS,
    DB_NAME: name,
    DB_URL: `postgres://${PG_USER}:${PG_PASS}@${PG_HOST}:${PG_PORT}/${name}`,
  };
}

// ── MySQL ──

async function setupMysql(example, hash) {
  const name = dbName(hash);

  const admin = await mysql.createConnection({
    host: MY_HOST, port: MY_PORT,
    user: MY_USER, password: MY_PASS,
  });
  try {
    await admin.query(`DROP DATABASE IF EXISTS \`${name}\``);
    await admin.query(`CREATE DATABASE \`${name}\``);
  } finally {
    await admin.end();
  }

  const userConn = await mysql.createConnection({
    host: MY_HOST, port: MY_PORT,
    user: MY_USER, password: MY_PASS,
    database: name,
    multipleStatements: true,
  });
  try {
    const { schema, seed } = await loadTemplate('mysql', example.db_schema);
    if (schema) await userConn.query(schema);
    if (seed && example.db_seed !== 'false' && example.db_seed !== false) {
      await userConn.query(seed);
    }
  } finally {
    await userConn.end();
  }

  return {
    DB_HOST: MY_HOST,
    DB_PORT: String(MY_PORT),
    DB_USER: MY_USER,
    DB_PASS: MY_PASS,
    DB_NAME: name,
    DB_URL: `mysql://${MY_USER}:${MY_PASS}@${MY_HOST}:${MY_PORT}/${name}`,
  };
}

// ── Public API ──

export async function setupDatabase(example, hash) {
  const db = example.database;
  if (!db) return null;
  if (db === 'postgres') return setupPostgres(example, hash);
  if (db === 'mysql') return setupMysql(example, hash);
  throw new Error(`Unknown database engine: ${db}`);
}

export async function teardownDatabase(example, hash) {
  const db = example.database;
  if (!db) return;
  if (example.db_persistent === true || example.db_persistent === 'true') return;

  const name = dbName(hash);

  if (db === 'postgres') {
    const admin = new pg.Client({
      host: PG_HOST, port: PG_PORT,
      user: PG_USER, password: PG_PASS,
      database: PG_DB,
    });
    try {
      await admin.connect();
      await admin.query(`DROP DATABASE IF EXISTS "${name}"`);
    } catch { /* container may be down */ } finally {
      await admin.end().catch(() => {});
    }
  } else if (db === 'mysql') {
    let admin;
    try {
      admin = await mysql.createConnection({
        host: MY_HOST, port: MY_PORT,
        user: MY_USER, password: MY_PASS,
      });
      await admin.query(`DROP DATABASE IF EXISTS \`${name}\``);
    } catch { /* container may be down */ } finally {
      if (admin) await admin.end().catch(() => {});
    }
  }
}

export async function cleanupOrphanDatabases() {
  // Postgres: drop all learn_* databases
  try {
    const admin = new pg.Client({
      host: PG_HOST, port: PG_PORT,
      user: PG_USER, password: PG_PASS,
      database: PG_DB,
    });
    await admin.connect();
    const { rows } = await admin.query(
      "SELECT datname FROM pg_database WHERE datname LIKE 'learn_%'"
    );
    for (const row of rows) {
      await admin.query(`DROP DATABASE IF EXISTS "${row.datname}"`).catch(() => {});
    }
    await admin.end();
  } catch { /* postgres not running */ }

  // MySQL: drop all learn_* databases
  try {
    const admin = await mysql.createConnection({
      host: MY_HOST, port: MY_PORT,
      user: MY_USER, password: MY_PASS,
    });
    const [rows] = await admin.query(
      "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME LIKE 'learn_%'"
    );
    for (const row of rows) {
      await admin.query(`DROP DATABASE IF EXISTS \`${row.SCHEMA_NAME}\``).catch(() => {});
    }
    await admin.end();
  } catch { /* mysql not running */ }
}

/** CLI `docker` o `podman` si existe en PATH (compartido con runner Docker de ejemplos). */
export function getContainerCli() {
  for (const cmd of ['docker', 'podman']) {
    try {
      execSync(`${cmd} --version`, { stdio: 'ignore' });
      return cmd;
    } catch { /* not found */ }
  }
  return null;
}

export async function checkDatabaseContainers() {
  const engine = getContainerCli();
  if (!engine) return { ok: false, engine: null, postgres: false, mysql: false };

  let pgOk = false;
  let myOk = false;

  try {
    const { stdout } = await execAsync(`${engine} ps -q -f name=learn-systems-postgres`);
    pgOk = stdout.trim().length > 0;
  } catch {}

  try {
    const { stdout } = await execAsync(`${engine} ps -q -f name=learn-systems-mysql`);
    myOk = stdout.trim().length > 0;
  } catch {}

  return { ok: pgOk || myOk, engine, postgres: pgOk, mysql: myOk };
}

export async function listTemplates() {
  const result = {};
  for (const engine of ['postgres', 'mysql']) {
    const engineDir = path.join(TEMPLATES_DIR, engine);
    try {
      const entries = await fs.readdir(engineDir, { withFileTypes: true });
      result[engine] = entries.filter(e => e.isDirectory()).map(e => e.name).sort();
    } catch {
      result[engine] = [];
    }
  }
  return result;
}

export async function inspectDatabase(engine, dbNameStr) {
  if (engine === 'postgres') {
    const client = new pg.Client({
      host: PG_HOST, port: PG_PORT,
      user: PG_USER, password: PG_PASS,
      database: dbNameStr,
    });
    await client.connect();
    try {
      const { rows: tables } = await client.query(`
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public' ORDER BY table_name
      `);
      const result = [];
      for (const t of tables) {
        const { rows: cols } = await client.query(`
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = $1
          ORDER BY ordinal_position
        `, [t.table_name]);
        result.push({ table: t.table_name, columns: cols });
      }
      return result;
    } finally {
      await client.end();
    }
  } else if (engine === 'mysql') {
    const conn = await mysql.createConnection({
      host: MY_HOST, port: MY_PORT,
      user: MY_USER, password: MY_PASS,
      database: dbNameStr,
    });
    try {
      const [tables] = await conn.query(
        `SELECT TABLE_NAME as table_name FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?`,
        [dbNameStr]
      );
      const result = [];
      for (const t of tables) {
        const [cols] = await conn.query(
          `SELECT COLUMN_NAME as column_name, DATA_TYPE as data_type, IS_NULLABLE as is_nullable, COLUMN_DEFAULT as column_default
           FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION`,
          [dbNameStr, t.table_name]
        );
        result.push({ table: t.table_name, columns: cols });
      }
      return result;
    } finally {
      await conn.end();
    }
  }
  throw new Error(`Unknown engine: ${engine}`);
}

export async function queryDatabase(engine, dbNameStr, sql) {
  const trimmed = sql.trim().replace(/;$/, '');
  const upper = trimmed.toUpperCase();
  if (!upper.startsWith('SELECT') && !upper.startsWith('WITH') && !upper.startsWith('EXPLAIN')) {
    throw new Error('Only SELECT, WITH, and EXPLAIN queries are allowed');
  }

  if (engine === 'postgres') {
    const client = new pg.Client({
      host: PG_HOST, port: PG_PORT,
      user: PG_USER, password: PG_PASS,
      database: dbNameStr,
    });
    await client.connect();
    try {
      const { rows, fields } = await client.query(trimmed);
      return { columns: fields.map(f => f.name), rows };
    } finally {
      await client.end();
    }
  } else if (engine === 'mysql') {
    const conn = await mysql.createConnection({
      host: MY_HOST, port: MY_PORT,
      user: MY_USER, password: MY_PASS,
      database: dbNameStr,
    });
    try {
      const [rows, fields] = await conn.query(trimmed);
      return { columns: fields.map(f => f.name), rows };
    } finally {
      await conn.end();
    }
  }
  throw new Error(`Unknown engine: ${engine}`);
}
