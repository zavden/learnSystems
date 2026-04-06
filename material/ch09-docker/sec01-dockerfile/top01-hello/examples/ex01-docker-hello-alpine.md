---
language: docker
mode: multi-file
example_description: "Build Alpine y echo en contenedor"
example_stage: minimal
docker_build_timeout_ms: 180000
timeout_ms: 30000
---

# Docker: hola Alpine

Imagen minima: descarga `alpine` (la primera vez puede tardar) y ejecuta un `echo`.

## @file Dockerfile
## @lang dockerfile
## @role manifest

```dockerfile
FROM alpine:3.19
# Forma exec: sin sh -c, asi los parentesis no pasan por el shell.
CMD ["echo", "Hello from Docker (LearnSystems)"]
```
