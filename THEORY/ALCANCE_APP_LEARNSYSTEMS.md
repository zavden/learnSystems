# Alcance de LearnSystems frente al temario (THEORY)

Este archivo resume **qué partes del temario definidos en `BLOQUE_XX.md` no se pueden cubrir dentro de la app** tal como está hoy (editor + runners en `material/`). Sirve para planificar **laboratorios fuera de la app** (terminal del sistema, VM, Docker Compose manual, etc.).

La app **sí** cubre bien: código **C / Rust (Cargo) / Go / Node·TS**, **Make / CMake**, **`pkg-config`**, **bases de datos** (Postgres/MySQL con Docker en el host), y ejemplos **`language: docker`** (Dockerfile o Compose en archivos virtuales, red `learn-systems-net`).

---

## Bloque 1 — Docker y entorno de laboratorio

**Principalmente fuera de la app**

- Operación habitual del motor: **Hub**, tags/digests, `docker image inspect` / `history`, **prune**, `system df`, comparación **rootful vs rootless**, **Podman** (pods, `podman generate systemd`, `podman-compose`).
- **Redes** avanzadas (overlay, publicar puertos, binding a interfaces): el runner **no** publica puertos al host por defecto.
- **Volúmenes y bind mounts** en profundidad, permisos UID/GID host↔contenedor.
- **Seguridad**: capabilities, seccomp, **docker scout**, firmas de imágenes.
- **Laboratorio “imagen dev del curso”** (Debian/Alma con toolchain completo): se puede *documentar* y construir en la app, pero **GDB/Valgrind interactivos** y flujos tipo shell dentro del contenedor no sustituyen un TTY real.

**Parcialmente en la app**

- **Dockerfile** y **Compose** (sintaxis, multi-stage, `.dockerignore`): practicable como archivos virtuales; no sustituye el **CLI completo** del temario.

---

## Bloque 2 — Fundamentos de Linux

**Casi todo fuera de la app**

No hay runner de **shell** ni acceso al sistema anfitrión como administrador. Quedan **fuera** (lista representativa):

- **FHS**, `/proc`, `/sys`, `/dev`, diferencias entre distribuciones.
- **Usuarios, grupos, permisos, ACLs**, SELinux/AppArmor (más allá de una mención teórica).
- **Procesos**: `ps`, `top`, señales, `nice`, jobs, daemons, cgroups en práctica.
- **Paquetes**: **APT**, **DNF**, `rpm`/`dpkg`, compilación desde fuente en el sistema.
- **Shell scripting** completo (**bash**, `sed`, `awk`, pipelines, `getopts`, etc.).
- **Systemd** (unidades, targets, **journalctl** en profundidad).
- **Cron**, **at**, **systemd timers**.
- **rsyslog**, **logrotate**.
- **Monitoreo**: `vmstat`, `iostat`, `sar`, etc.
- **NTP/Chrony**, zonas horarias, **locale** a nivel sistema.

*La app puede enlazar teoría en `material/` y ejemplos puntuales en C que lean `/proc`, pero no enseña administración Linux.*

---

## Bloque 3 — Fundamentos de C

**Fuera o solo en terminal del alumno**

- **GDB** (breakpoints, sesiones interactivas), **Valgrind**, **strace** como herramientas del laboratorio: la app **compila y ejecuta** el programa; **no** invoca esas herramientas.
- Temario que dependa de **instalar** bibliotecas o cabeceras en el sistema global del alumno (más allá de lo que resuelva un `build` autocontenido).

**Bien cubierto en la app**

- **GCC**, flags, enlace, **sanitizers** vía `cflags`, multi-archivo, estática/dinámica y **dlopen** si el `build` y el host lo permiten (como en el material de enlace).

---

## Bloque 4 — Sistemas de compilación (Make, CMake, pkg-config)

**Bien cubierto en la app**

- **Make**, **CMake**, integración típica con **`pkg-config`** en ejemplos.

**Fuera o marginal**

- **Instalación** de `.pc` en el sistema, **`cmake --install`** en rutas del sistema, generadores o flujos que asuman **Ninja** u otra toolchain no configurada en el ejemplo.

---

## Bloque 5 — Fundamentos de Rust

**Fuera del flujo actual del servidor**

- **`cargo test`**, **`cargo clippy`**, **`cargo miri`**, **`cargo-expand`**: el servidor hace **`cargo build`** y ejecuta el binario; no hay modo “solo tests” o “clippy”.
- **`rustfmt`** como paso integrado.

**Bien cubierto**

- **Cargo** proyecto, dependencias **crates.io**, **workspaces**, **features**, `release`, código que compile y se ejecute.

---

## Bloque 6 — Programación de sistemas en C

**En la app (con límites)**

- Programas con **syscalls**, **fork**, **pipes**, **sockets**, **pthreads**, **mmap**, etc.: suelen **compilar y ejecutarse** en el host del servidor; hay que ajustar **timeouts** y expectativas.

**Fuera o pobre en la app**

- **`strace`**, **GDB**, **flock**/escenarios largos de depuración: **terminal**.
- **Servidores que quedan escuchando** (HTTP, chat): la consola SSE y el **timeout** no están pensados para servicios persistentes; mejor laboratorio externo o run muy acotado.
- Políticas del kernel, **namespaces**, límites reales de **ulimit** en multiusuario: no se “simulan” en la app.

---

## Bloque 7 — Programación de sistemas en Rust

**En la app**

- **std::thread**, **std::net**, **Arc/Mutex**, muchos crates con **`cargo build`**; **Tokio** si el proyecto compila y el run termina en tiempo razonable.

**Fuera o frágil**

- **Miri**, **ThreadSanitizer**, **perf**, **cargo-expand**, **profiling**: **terminal**.
- **FFI** pesado (**bindgen**, enlazar bibliotecas C del sistema): puede fallar según lo instalado en el host; laboratorio local suele ser más fiable.
- **reqwest** / red en run: depende de red y políticas del entorno.

---

## Resumen

| Área | En la app | Fuera (laboratorio / terminal / VM) |
|------|-----------|-------------------------------------|
| Edición y run de código (C, Rust, Go, Node, Make, CMake) | Sí | — |
| SQL con Postgres/MySQL (Docker curso) | Sí | — |
| Dockerfile / Compose como ejemplo | Parcial | CLI Docker/Podman completo, redes/puertos/volúmenes reales |
| Linux, systemd, paquetes, shell, cron, logs | No | Casi todo B02 |
| GDB, Valgrind, strace, perf, miri, clippy | No | Herramientas en host |
| `cargo test` / flujos de calidad Rust | No | Terminal o futuras extensiones del servidor |

*Última revisión alineada con LearnSystems **1.0** (sin pretender listar cada `Txx` de los `BLOQUE_XX.md`; ante duda, si el tema es **administración del SO** o **herramienta de depuración/traza**, asumir **fuera de la app**).*
