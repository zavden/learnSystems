---
topic_title: "Fase 16 — Herramientas de terminal y enlace (C)"
topic_description: "Tabla de referencia THEORY + ejemplos ejecutables en material/ (sin integrar GDB en la app)."
---

# Fase 16: syllabus y terminal

Los bloques largos del curso estan en **`THEORY/`** como lectura. Aqui tienes **comandos tipicos en Linux** para practicar **fuera** de LearnSystems (terminal del sistema), al lado del codigo que si ejecutas **dentro** de la app.

## Tabla: herramienta → comando (referencia)

| Herramienta | Comando / notas |
|-------------|-----------------|
| **GDB** | `gdb -q ./program`, luego `run`, `bt`, `break main`, `next` |
| **Valgrind (memcheck)** | `valgrind --leak-check=full ./program` |
| **AddressSanitizer** | compilar con `gcc -fsanitize=address -g ...` y ejecutar el binario |
| **strace** | `strace -f ./program` o `strace -e trace=openat ./program` |
| **cargo clippy** | `cargo clippy` (en el directorio del proyecto Cargo) |
| **cargo miri** | `cargo +nightly miri test` (proyectos Rust con tests) |

En LearnSystems **no** se lanzan estos comandos: el servidor solo ejecuta el binario/script del ejemplo. Usa la tabla cuando trabajes el mismo codigo en un directorio local.

## Ejemplos en `examples/` (esta carpeta)

| Archivo | Que prueba |
|---------|------------|
| `ex01-c-static-ar.md` | Biblioteca **estatica** `.a` con `ar` + `build:` |
| `ex02-c-shared-so.md` | Biblioteca **compartida** `.so` + enlace dinamico |
| `ex03-c-dlopen.md` | Carga con **dlopen** (`-ldl`) |
| `ex04-cmake-shared.md` | **CMake** `add_library(... SHARED)` |
| `ex05-make-static-lib.md` | **Makefile** + `.a` |
| `ex06-go-timeout.md` | **`timeout_ms`** alto (proceso lento) |
| `ex07-c-sleep-timeout.md` | **`timeout_ms`** en C (`sleep`) |

## Timeout (`16.3`)

Por defecto el run usa un limite de tiempo (ver `LEARN_SYSTEMS_TIMEOUT` / `timeout_ms` en frontmatter). Los ejemplos **ex06** y **ex07** llevan `timeout_ms` explícito para no cortar antes de tiempo.
