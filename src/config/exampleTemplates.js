/** Texto seguro para frontmatter en una linea (comillas YAML). */
export function fmYamlText(s, fallback = '') {
  const raw = s != null && String(s).trim() ? String(s) : fallback;
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\n+/g, ' || ')
    .replace(/"/g, "'")
    .trim();
}

export const TEMPLATES = {
  'go-single': {
    label: 'Go — single file',
    language: 'go',
    mode: 'single',
    generate: (name) => `---
language: go
example_description: "${name}"
example_stage: minimal
---

# Go

\`\`\`go
package main

import "fmt"

func main() {
    fmt.Println("Hello from ${name}")
}
\`\`\`
`,
  },

  'go-multi': {
    label: 'Go — multi file (go.mod)',
    language: 'go',
    mode: 'multi',
    generate: (name) => `---
language: go
mode: multi-file
entry: main.go
example_description: "${name}"
example_stage: intermediate
---

## @file go.mod
## @lang mod
## @role manifest

\`\`\`mod
module exercise

go 1.22
\`\`\`

## @file main.go
## @lang go
## @role entry

\`\`\`go
package main

import "fmt"

func main() {
    fmt.Println("Hello from ${name}")
}
\`\`\`
`,
  },

  'c-single': {
    label: 'C — single file',
    language: 'c',
    mode: 'single',
    generate: (name) => `---
language: c
example_description: "${name}"
example_stage: minimal
---

# C

\`\`\`c
#include <stdio.h>

int main(void) {
    printf("Hello from ${name}\\n");
    return 0;
}
\`\`\`
`,
  },

  'c-multi': {
    label: 'C — multi file (headers)',
    language: 'c',
    mode: 'multi',
    generate: (name) => `---
language: c
mode: multi-file
entry: main.c
build: gcc -Wall -O2 main.c utils.c -o program
example_description: "${name}"
example_stage: intermediate
---

## @file utils.h
## @lang h
## @role header

\`\`\`c
#ifndef UTILS_H
#define UTILS_H

void greet(const char *name);

#endif
\`\`\`

## @file utils.c
## @lang c
## @role module

\`\`\`c
#include <stdio.h>
#include "utils.h"

void greet(const char *name) {
    printf("Hello, %s!\\n", name);
}
\`\`\`

## @file main.c
## @lang c
## @role entry

\`\`\`c
#include "utils.h"

int main(void) {
    greet("${name}");
    return 0;
}
\`\`\`
`,
  },

  'rust-single': {
    label: 'Rust — single file',
    language: 'rust',
    mode: 'single',
    generate: (name) => `---
language: rust
example_description: "${name}"
example_stage: minimal
---

# Rust

\`\`\`rust
fn main() {
    println!("Hello from ${name}");
}
\`\`\`
`,
  },

  'rust-multi': {
    label: 'Rust — multi file (Cargo)',
    language: 'rust',
    mode: 'multi',
    generate: (name) => `---
language: rust
mode: multi-file
entry: src/main.rs
example_description: "${name}"
example_stage: intermediate
---

## @file Cargo.toml
## @lang toml
## @role manifest

\`\`\`toml
[package]
name = "exercise"
version = "0.1.0"
edition = "2021"

[dependencies]
\`\`\`

## @file src/main.rs
## @lang rust
## @role entry

\`\`\`rust
fn main() {
    println!("Hello from ${name}");
}
\`\`\`
`,
  },

  'node-single': {
    label: 'Node.js — single file',
    language: 'node',
    mode: 'single',
    generate: (name) => `---
language: node
example_description: "${name}"
example_stage: minimal
---

# Node

\`\`\`javascript
console.log('Hello from ${name}');
\`\`\`
`,
  },

  'node-multi': {
    label: 'Node.js — multi file (package.json)',
    language: 'node',
    mode: 'multi',
    generate: (name) => `---
language: node
mode: multi-file
entry: src/index.js
example_description: "${name}"
example_stage: intermediate
---

## @file package.json
## @lang json
## @role manifest

\`\`\`json
{
  "name": "exercise",
  "version": "1.0.0",
  "type": "module"
}
\`\`\`

## @file src/index.js
## @lang javascript
## @role entry

\`\`\`javascript
console.log('Hello from ${name}');
\`\`\`
`,
  },

  'ts-single': {
    label: 'TypeScript — single file',
    language: 'typescript',
    mode: 'single',
    generate: (name) => `---
language: typescript
example_description: "${name}"
example_stage: minimal
---

# TypeScript

\`\`\`typescript
const greeting: string = 'Hello from ${name}';
console.log(greeting);
\`\`\`
`,
  },

  'ts-multi': {
    label: 'TypeScript — multi file (package.json)',
    language: 'typescript',
    mode: 'multi',
    generate: (name) => `---
language: typescript
mode: multi-file
entry: src/index.ts
example_description: "${name}"
example_stage: intermediate
---

## @file package.json
## @lang json
## @role manifest

\`\`\`json
{
  "name": "exercise",
  "version": "1.0.0",
  "type": "module",
  "devDependencies": {
    "tsx": "^4.0.0"
  }
}
\`\`\`

## @file src/index.ts
## @lang typescript
## @role entry

\`\`\`typescript
const greeting: string = 'Hello from ${name}';
console.log(greeting);
\`\`\`
`,
  },

  'exercise-go': {
    label: 'Ejercicio Go',
    language: 'go',
    mode: 'single',
    isExercise: true,
    generate: (name, opts = {}) => {
      const desc = fmYamlText(opts.exerciseDescription ?? name, name);
      const title = fmYamlText(opts.exerciseTitle ?? name, name);
      const instr = fmYamlText(opts.instructions, 'Paso 1 || Paso 2 || Paso 3');
      const hints = fmYamlText(opts.hints, 'Pista 1 || Pista 2');
      const locked = (opts.lockedFiles || '').trim();
      const lockedLine = locked ? `exercise_locked_files: ${locked}\n` : '';
      return `---
language: go
example_description: "${desc}"
example_stage: exercise
exercise: true
exercise_title: "${title}"
exercise_instructions: "${instr}"
exercise_hints: "${hints}"
${lockedLine}---

# Go

\`\`\`go
package main

import "fmt"

func main() {
    // TODO: completa el ejercicio
    fmt.Println("Implementa el ejercicio")
}
\`\`\`
`;
    },
  },

  'exercise-c': {
    label: 'Ejercicio C',
    language: 'c',
    mode: 'single',
    isExercise: true,
    generate: (name, opts = {}) => {
      const desc = fmYamlText(opts.exerciseDescription ?? name, name);
      const title = fmYamlText(opts.exerciseTitle ?? name, name);
      const instr = fmYamlText(opts.instructions, 'Paso 1 || Paso 2 || Paso 3');
      const hints = fmYamlText(opts.hints, 'Pista 1 || Pista 2');
      const locked = (opts.lockedFiles || '').trim();
      const lockedLine = locked ? `exercise_locked_files: ${locked}\n` : '';
      return `---
language: c
example_description: "${desc}"
example_stage: exercise
exercise: true
exercise_title: "${title}"
exercise_instructions: "${instr}"
exercise_hints: "${hints}"
${lockedLine}---

# C

\`\`\`c
#include <stdio.h>

int main(void) {
    // TODO: completa el ejercicio
    printf("Implementa el ejercicio\\n");
    return 0;
}
\`\`\`
`;
    },
  },

  'exercise-rust': {
    label: 'Ejercicio Rust',
    language: 'rust',
    mode: 'single',
    isExercise: true,
    generate: (name, opts = {}) => {
      const desc = fmYamlText(opts.exerciseDescription ?? name, name);
      const title = fmYamlText(opts.exerciseTitle ?? name, name);
      const instr = fmYamlText(opts.instructions, 'Paso 1 || Paso 2 || Paso 3');
      const hints = fmYamlText(opts.hints, 'Pista 1 || Pista 2');
      const locked = (opts.lockedFiles || '').trim();
      const lockedLine = locked ? `exercise_locked_files: ${locked}\n` : '';
      return `---
language: rust
example_description: "${desc}"
example_stage: exercise
exercise: true
exercise_title: "${title}"
exercise_instructions: "${instr}"
exercise_hints: "${hints}"
${lockedLine}---

# Rust

\`\`\`rust
fn main() {
    // TODO: completa el ejercicio
    println!("Implementa el ejercicio");
}
\`\`\`
`;
    },
  },

  'exercise-node': {
    label: 'Ejercicio Node.js',
    language: 'node',
    mode: 'single',
    isExercise: true,
    generate: (name, opts = {}) => {
      const desc = fmYamlText(opts.exerciseDescription ?? name, name);
      const title = fmYamlText(opts.exerciseTitle ?? name, name);
      const instr = fmYamlText(opts.instructions, 'Paso 1 || Paso 2 || Paso 3');
      const hints = fmYamlText(opts.hints, 'Pista 1 || Pista 2');
      const locked = (opts.lockedFiles || '').trim();
      const lockedLine = locked ? `exercise_locked_files: ${locked}\n` : '';
      return `---
language: node
example_description: "${desc}"
example_stage: exercise
exercise: true
exercise_title: "${title}"
exercise_instructions: "${instr}"
exercise_hints: "${hints}"
${lockedLine}---

# Node

\`\`\`javascript
// TODO: completa el ejercicio
console.log('Implementa el ejercicio');
\`\`\`
`;
    },
  },

  'exercise-ts': {
    label: 'Ejercicio TypeScript',
    language: 'typescript',
    mode: 'single',
    isExercise: true,
    generate: (name, opts = {}) => {
      const desc = fmYamlText(opts.exerciseDescription ?? name, name);
      const title = fmYamlText(opts.exerciseTitle ?? name, name);
      const instr = fmYamlText(opts.instructions, 'Paso 1 || Paso 2 || Paso 3');
      const hints = fmYamlText(opts.hints, 'Pista 1 || Pista 2');
      const locked = (opts.lockedFiles || '').trim();
      const lockedLine = locked ? `exercise_locked_files: ${locked}\n` : '';
      return `---
language: typescript
example_description: "${desc}"
example_stage: exercise
exercise: true
exercise_title: "${title}"
exercise_instructions: "${instr}"
exercise_hints: "${hints}"
${lockedLine}---

# TypeScript

\`\`\`typescript
// TODO: completa el ejercicio
const msg: string = 'Implementa el ejercicio';
console.log(msg);
\`\`\`
`;
    },
  },

  'make-hello': {
    label: 'Make — proyecto minimo (gcc)',
    language: 'make',
    mode: 'multi-file',
    generate: (name) => {
      const mf = [
        'CC = gcc',
        'CFLAGS += -Wall -O2',
        '',
        '.PHONY: all',
        'all: hello',
        '',
        'hello: hello.c',
        '\t$(CC) $(CFLAGS) -o hello hello.c',
      ].join('\n');
      const desc = fmYamlText(name, 'Make minimo');
      return `---
language: make
mode: multi-file
entry: hello
make_flags: "-j4"
example_description: "${desc}"
example_stage: minimal
---

## @file Makefile
## @lang makefile
## @role manifest

\`\`\`makefile
${mf}
\`\`\`

## @file hello.c
## @lang c
## @role entry

\`\`\`c
#include <stdio.h>

int main(void) {
    printf("Hello from Make: ${name.replace(/"/g, "'")}\\n");
    return 0;
}
\`\`\`
`;
    },
  },

  'cmake-hello': {
    label: 'CMake — ejecutable C minimo',
    language: 'cmake',
    mode: 'multi-file',
    generate: (name) => {
      const desc = fmYamlText(name, 'CMake minimo');
      const cmake = [
        'cmake_minimum_required(VERSION 3.16)',
        'project(hello_c LANGUAGES C)',
        'add_executable(hello hello.c)',
      ].join('\n');
      return `---
language: cmake
mode: multi-file
entry: build/hello
cmake_build_dir: build
example_description: "${desc}"
example_stage: minimal
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

\`\`\`cmake
${cmake}
\`\`\`

## @file hello.c
## @lang c
## @role entry

\`\`\`c
#include <stdio.h>

int main(void) {
    printf("Hello from CMake: ${name.replace(/"/g, "'")}\\n");
    return 0;
}
\`\`\`
`;
    },
  },

  'docker-hello': {
    label: 'Docker — Alpine hola',
    language: 'docker',
    mode: 'multi-file',
    generate: (name) => {
      const desc = fmYamlText(name, 'Docker Alpine minimo');
      return `---
language: docker
mode: multi-file
example_description: "${desc}"
example_stage: minimal
docker_build_timeout_ms: 180000
timeout_ms: 30000
---

## @file Dockerfile
## @lang dockerfile
## @role manifest

\`\`\`dockerfile
FROM alpine:3.19
CMD ["echo", "Hello from Docker (LearnSystems)"]
\`\`\`
`;
    },
  },
};

export function getExerciseTemplatesList() {
  return Object.entries(TEMPLATES)
    .filter(([, t]) => t.isExercise)
    .map(([id, t]) => ({ id, label: t.label, language: t.language, mode: t.mode }));
}

export function buildExerciseMarkdown(templateId, fields) {
  const tpl = TEMPLATES[templateId];
  if (!tpl?.isExercise) throw new Error('Plantilla de ejercicio no valida');
  const name = fields?.name?.trim() || 'ejercicio';
  return tpl.generate(name, {
    exerciseTitle: fields.exerciseTitle,
    exerciseDescription: fields.exerciseDescription,
    instructions: fields.instructions,
    hints: fields.hints,
    lockedFiles: fields.lockedFiles,
  });
}

/** Consulta de ejemplo segun plantilla en db-templates/ (mismo SQL en pg y mysql salvo tipos). */
function _sampleSqlForSchema(schema) {
  switch (schema) {
    case 'ecommerce':
      return "SELECT name, email FROM customers LIMIT 5";
    case 'blog':
      return "SELECT title, published FROM posts LIMIT 5";
    case 'employees':
    default:
      return "SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 5";
  }
}

/**
 * Genera un ejemplo Node multi-file con frontmatter database: para Postgres o MySQL.
 * Requiere `docker compose up -d` y plantillas en `db-templates/{postgres,mysql}/<dbSchema>/`.
 */
export function buildDatabaseExampleMarkdown(fields) {
  const name = fields?.name?.trim() || 'consulta-db';
  const database = fields?.database === 'mysql' ? 'mysql' : 'postgres';
  const dbSchema = ['employees', 'ecommerce', 'blog'].includes(fields?.dbSchema)
    ? fields.dbSchema
    : 'employees';
  const desc = fmYamlText(fields?.exampleDescription ?? name, name);
  const sql = _sampleSqlForSchema(dbSchema);
  const sqlJs = sql.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

  if (database === 'postgres') {
    return `---
language: node
mode: multi-file
entry: index.js
database: postgres
db_schema: ${dbSchema}
db_seed: true
example_description: "${desc}"
example_stage: minimal
---

## @file package.json
## @lang json
## @role manifest

\`\`\`json
{
  "name": "pg-${name.replace(/[^a-z0-9-]/gi, '-').slice(0, 40) || 'example'}",
  "type": "module",
  "dependencies": {
    "pg": "^8.11.0"
  }
}
\`\`\`

## @file index.js
## @lang javascript
## @role entry

\`\`\`javascript
import pg from 'pg';

const client = new pg.Client({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

await client.connect();

const { rows } = await client.query(
  "${sqlJs}"
);

console.log(JSON.stringify(rows, null, 2));

await client.end();
\`\`\`
`;
  }

  return `---
language: node
mode: multi-file
entry: index.js
database: mysql
db_schema: ${dbSchema}
db_seed: true
example_description: "${desc}"
example_stage: minimal
---

## @file package.json
## @lang json
## @role manifest

\`\`\`json
{
  "name": "mysql-${name.replace(/[^a-z0-9-]/gi, '-').slice(0, 40) || 'example'}",
  "type": "module",
  "dependencies": {
    "mysql2": "^3.11.0"
  }
}
\`\`\`

## @file index.js
## @lang javascript
## @role entry

\`\`\`javascript
import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
});

const [rows] = await conn.query(
  "${sqlJs}"
);

console.log(JSON.stringify(rows, null, 2));

await conn.end();
\`\`\`
`;
}

export function getTemplatesByCategory() {
  const categories = {
    'Go': [],
    'C': [],
    'Rust': [],
    'Node.js / TypeScript': [],
    'Make / CMake': [],
    'Docker': [],
    'Ejercicios': [],
  };

  for (const [id, tpl] of Object.entries(TEMPLATES)) {
    if (tpl.isExercise) {
      categories['Ejercicios'].push({ id, ...tpl });
    } else if (tpl.language === 'go') {
      categories['Go'].push({ id, ...tpl });
    } else if (tpl.language === 'c') {
      categories['C'].push({ id, ...tpl });
    } else if (tpl.language === 'rust') {
      categories['Rust'].push({ id, ...tpl });
    } else if (tpl.language === 'make' || tpl.language === 'cmake') {
      categories['Make / CMake'].push({ id, ...tpl });
    } else if (tpl.language === 'docker') {
      categories['Docker'].push({ id, ...tpl });
    } else {
      categories['Node.js / TypeScript'].push({ id, ...tpl });
    }
  }

  return categories;
}
