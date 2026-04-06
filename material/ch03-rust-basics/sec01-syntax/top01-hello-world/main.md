---
topic_title: "Hello World en Rust"
topic_description: "Tu primer programa en Rust"
---

# Hello World en Rust

Rust es un lenguaje de sistemas enfocado en seguridad de memoria, concurrencia y rendimiento. El compilador garantiza la ausencia de data races y accesos invalidos a memoria en tiempo de compilacion.

## Estructura minima

```rust
fn main() {
    println!("Hola mundo");
}
```

`println!` es una macro (nota el `!`). Las macros en Rust son como funciones pero con superpoderes en tiempo de compilacion.

## Compilar y ejecutar

```bash
rustc main.rs -o program
./program
```

Para proyectos mas grandes, usa Cargo (el gestor de paquetes de Rust):

```bash
cargo new mi-proyecto
cd mi-proyecto
cargo run
```
