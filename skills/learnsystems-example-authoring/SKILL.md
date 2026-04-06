# Skill: LearnSystems Example Authoring

Guia para crear ejemplos ejecutables en LearnSystems.

## Formato de ejemplos

Cada ejemplo es un archivo `.md` en `material/chXX-nombre/secXX-nombre/topXX-nombre/examples/`.

### Bloque legacy (single-file)

Para programas de un solo archivo:

```markdown
---
language: go
example_description: "Descripcion corta"
example_stage: minimal
---

# Go

```go
package main

import "fmt"

func main() {
    fmt.Println("Hola")
}
```
```

Headers validos por lenguaje:
- C: `# C`
- Rust: `# Rust`
- Go: `# Go`
- Node: `# Node`, `# JavaScript`, `# Node.js`
- TypeScript: `# TypeScript`
- Docker: `# Dockerfile`, `# Docker`

### Virtual files (multi-file)

Para programas con multiples archivos:

```markdown
---
language: rust
mode: multi-file
entry: src/main.rs
---

## @file Cargo.toml
## @lang toml
## @role manifest

```toml
[package]
name = "exercise"
version = "0.1.0"
edition = "2021"
```

## @file src/main.rs
## @lang rust
## @role entry

```rust
fn main() {
    println!("Hola");
}
```
```

### Directivas de virtual files

- `## @file PATH` — ruta relativa del archivo
- `## @lang LANGUAGE` — lenguaje del bloque
- `## @role ROLE` — clasificacion: `entry`, `manifest`, `module`, `header`, `data`

### Frontmatter

| Clave | Valores | Obligatorio |
|-------|---------|-------------|
| `language` | `c`, `rust`, `go`, `node`, `typescript`, `docker` | Si |
| `mode` | `multi-file` | Solo si hay `@file` |
| `entry` | path relativo | Si en multi-file |
| `example_description` | texto | No |
| `example_stage` | `minimal`, `intermediate`, `exercise` | No |
| `build` | linea de compilacion (solo C) | No |
| `libraries` | `m\|pthread` (solo C) | No |

### Ejercicios

Anadir al frontmatter:

```yaml
exercise: true
exercise_title: "Titulo"
exercise_instructions: "Paso 1 || Paso 2 || Paso 3"
exercise_hints: "Pista 1 || Pista 2"
exercise_locked_files: src/main.rs
example_stage: exercise
```

## Reglas

1. Un archivo `.md` por ejemplo
2. El frontmatter `language` es obligatorio
3. En multi-file, `entry` es obligatorio
4. Separar instrucciones y hints con `||`
5. El codigo debe ser didactico y funcional
6. Incluir `example_description` para la galeria
