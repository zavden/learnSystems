# Skill: LearnSystems Theory Authoring

Guia para escribir teoria (archivos `main.md`) en LearnSystems.

## Ubicacion

La teoria va en `material/chXX-nombre/secXX-nombre/topXX-nombre/main.md`.

## Formato

Markdown estandar con frontmatter opcional:

```markdown
---
topic_title: "Titulo del topic"
topic_description: "Descripcion corta"
---

# Titulo

Contenido en Markdown estandar.

## Seccion

Texto explicativo con code snippets:

```go
fmt.Println("ejemplo")
```

## Ejercicios

[[exercise:ex01.md]]
```

## Embeds de ejercicios

- `[[exercise:ex01.md]]` — card clickeable con titulo del ejercicio
- `[[exercise:ex01.md-]]` — variante minimizada (solo titulo + boton)

El archivo referenciado debe existir en `examples/` del mismo topic.

## Reglas

1. Un `main.md` por topic
2. Usar Markdown estandar (parsed con `marked`)
3. Code snippets con fence blocks y lenguaje especificado
4. No mezclar teoria con ejemplos ejecutables — la teoria va en `main.md`, los ejemplos en `examples/`
5. Los embeds de ejercicios referencian archivos en `examples/`
6. Mantener el tono didactico y conciso
7. Usar tablas para comparaciones y listas para pasos
