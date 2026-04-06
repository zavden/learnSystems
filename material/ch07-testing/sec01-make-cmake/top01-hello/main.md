---
topic_title: "Make y CMake (pruebas)"
topic_description: "Ejemplos minimos y avanzados para validar runners Make/CMake en LearnSystems."
---

# Make y CMake

Abre un ejemplo en `examples/`, pulsa **Run** y revisa la consola (fases *compile* / *configure*).

## Tabla de ejemplos

| Archivo | Que prueba |
|---------|------------|
| `ex01-make-hello` | Make minimo, `make_flags`, binario `hello` |
| `ex02-cmake-hello` | CMake minimo, `cmake_build_dir`, `build/hello` |
| `ex03-make-multifile` | Varias reglas, `src/*.c`, objetos `.o`, `-j4` |
| `ex04-cmake-static-lib` | `add_library` STATIC + `add_executable` + `target_link_libraries` |
| `ex05-cmake-options` | `cmake_args` (`-D EXTRA=`, `CMAKE_BUILD_TYPE`, `SHOW_TAG`) |
| `ex06-make-pkgconfig-zlib` | `pkg_config: zlib` + Makefile (necesita **zlib-devel**) |
| `ex07-cmake-subdir-generator` | `add_subdirectory`, biblioteca en `lib/`, `-G Unix Makefiles` |

**Dependencia opcional**: para `ex06`, instala en el sistema `zlib` y el paquete de desarrollo (`zlib-devel` en Fedora) para que existan `zlib.h` y `pkg-config zlib`.
