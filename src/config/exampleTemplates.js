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
    generate: (name) => `---
language: go
example_description: "${name}"
example_stage: exercise
exercise: true
exercise_title: "${name}"
exercise_instructions: "Paso 1 || Paso 2 || Paso 3"
exercise_hints: "Pista 1 || Pista 2"
---

# Go

\`\`\`go
package main

import "fmt"

func main() {
    // TODO: completa el ejercicio
    fmt.Println("Implementa el ejercicio")
}
\`\`\`
`,
  },

  'exercise-c': {
    label: 'Ejercicio C',
    language: 'c',
    mode: 'single',
    isExercise: true,
    generate: (name) => `---
language: c
example_description: "${name}"
example_stage: exercise
exercise: true
exercise_title: "${name}"
exercise_instructions: "Paso 1 || Paso 2 || Paso 3"
exercise_hints: "Pista 1 || Pista 2"
---

# C

\`\`\`c
#include <stdio.h>

int main(void) {
    // TODO: completa el ejercicio
    printf("Implementa el ejercicio\\n");
    return 0;
}
\`\`\`
`,
  },

  'exercise-rust': {
    label: 'Ejercicio Rust',
    language: 'rust',
    mode: 'single',
    isExercise: true,
    generate: (name) => `---
language: rust
example_description: "${name}"
example_stage: exercise
exercise: true
exercise_title: "${name}"
exercise_instructions: "Paso 1 || Paso 2 || Paso 3"
exercise_hints: "Pista 1 || Pista 2"
---

# Rust

\`\`\`rust
fn main() {
    // TODO: completa el ejercicio
    println!("Implementa el ejercicio");
}
\`\`\`
`,
  },

  'exercise-node': {
    label: 'Ejercicio Node.js',
    language: 'node',
    mode: 'single',
    isExercise: true,
    generate: (name) => `---
language: node
example_description: "${name}"
example_stage: exercise
exercise: true
exercise_title: "${name}"
exercise_instructions: "Paso 1 || Paso 2 || Paso 3"
exercise_hints: "Pista 1 || Pista 2"
---

# Node

\`\`\`javascript
// TODO: completa el ejercicio
console.log('Implementa el ejercicio');
\`\`\`
`,
  },
};

export function getTemplatesByCategory() {
  const categories = {
    'Go': [],
    'C': [],
    'Rust': [],
    'Node.js / TypeScript': [],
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
    } else {
      categories['Node.js / TypeScript'].push({ id, ...tpl });
    }
  }

  return categories;
}
