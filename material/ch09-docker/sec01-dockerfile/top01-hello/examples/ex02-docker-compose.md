---
language: docker
mode: multi-file
example_description: "Compose: build + run servicio en learn-systems-net"
example_stage: minimal
docker_compose: true
docker_compose_service: app
docker_build_timeout_ms: 180000
timeout_ms: 30000
---

# Docker Compose: hola Alpine

Mismo resultado que el ejemplo con solo Dockerfile, pero el build y el run pasan por **`docker compose`**. El servicio **`app`** se une a la red externa **`learn-systems-net`** (creada por el runner).

## @file docker-compose.yml
## @lang yaml
## @role manifest

```yaml
services:
  app:
    build: .
    networks:
      - lsnet
networks:
  lsnet:
    name: learn-systems-net
    external: true
```

## @file Dockerfile
## @lang dockerfile
## @role manifest

```dockerfile
FROM alpine:3.19
CMD ["echo", "Hello from Compose (LearnSystems)"]
```
