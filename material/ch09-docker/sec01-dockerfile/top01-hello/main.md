---
topic_title: "Docker — primer build y run"
topic_description: "Ejemplos con language: docker; requieren Docker o Podman."
---

# Docker en LearnSystems

Los ejemplos con **`language: docker`** escriben un contexto (al menos un `Dockerfile`, o Compose con `docker_compose: true` y un fichero compose) en un directorio temporal, ejecutan **`docker build`** / **`docker compose build`** y **`docker run`** / **`docker compose run`** en la red **`learn-systems-net`**.

Requisitos: **Docker** o **Podman** en el PATH del servidor (el mismo motor que usa `docker compose` para las bases de datos del curso). Para Compose hace falta **Compose v2** (`docker compose`) o el binario **`docker-compose`** v1.
