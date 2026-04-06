---
name: learnsystems-theory-authoring
description: >-
  Teoría en main.md: estructura material/, frontmatter, Markdown, embeds de ejercicios,
  orden lexicográfico de nombres de ejemplo, ejemplo activo en sidebar, creación por app
  o manual, relación con examples/ y buenas prácticas.
---

# Skill: LearnSystems Theory Authoring

Guía para escribir **teoría** en LearnSystems: archivos `main.md` asociados a un **topic** (unidad didáctica que también puede tener ejemplos ejecutables en `examples/`).

**Versión de referencia del proyecto:** **1.0**.

El sistema está pensado para **aprendizaje personal**: puedes iterar el estilo (más narrativo, más tablas, más código) sin romper la app mientras respetes el frontmatter opcional y la sintaxis de embeds.

## Qué es un «topic»

Un **topic** es una carpeta:

```text
material/ch01-.../sec01-.../top01-nombre/
  main.md       ← teoría (este skill)
  examples/     ← ejemplos ejecutables (skill example-authoring)
```

- Si **solo** existe `main.md`, el topic aparece en el sidebar y al hacer clic puedes leer teoría (botón **Teoría** en la toolbar).
- Si además existe `examples/` con `.md`, el topic muestra la lista de ejemplos; el clic en la fila del topic **solo expande o colapsa** esa lista (no carga solo la teoría). Para ver **Teoría** o **Galería** del topic, abre antes un ejemplo de ese topic o usa los botones de la toolbar cuando el contexto ya este cargado (detalle en **README** y `learnsystems-repo-editing`).
- **Importante**: `main.md` y `examples/` deben estar bajo una carpeta **`topNN-nombre/`**, no directamente bajo `secNN-*`. El servidor solo indexa tres niveles (`ch` → `sec` → `top`).

## Crear el árbol de carpetas

### Manual

Crea `chNN-*`, `secNN-*`, `topNN-*` y coloca `main.md` donde corresponda. Reinicia o recarga el árbol si la app no refresca sola.

### Desde la app

- Botón **+** en la cabecera del sidebar, o
- Menú contextual en **capítulo** → nueva sección, en **sección** → nuevo topic, etc.

`CreateDialog` llama a `POST /api/create` con `type`: `chapter` | `section` | `topic`. Para **topic**, el servidor crea la carpeta, `examples/` vacía y un `main.md` mínimo con frontmatter `topic_title` / `topic_description`.

## Formato de `main.md`

### Frontmatter opcional

```markdown
---
topic_title: "Titulo mostrado en la UI"
topic_description: "Una linea de resumen"
---

# Titulo en Markdown

Cuerpo...
```

- Útil para consistencia si más adelante la galería o el sidebar muestran descripción.
- El cuerpo se parsea con **marked** en `TheoryViewer` (HTML); revisa que el Markdown sea válido.

### Markdown en el cuerpo

- Encabezados `#` … `##` … para estructura.
- Bloques de código con fences y etiqueta de lenguaje para resaltado.
- Listas, tablas, enlaces estándar.
- **No** mezcles aquí el código ejecutable del curso: ese código va en `examples/*.md` salvo snippets ilustrativos cortos.

## Embeds de ejercicios

Desde la teoría puedes enlazar un ejemplo que sea **ejercicio** (`exercise: true` en su frontmatter) sin repetir el enunciado:

```markdown
Practica lo anterior:

[[exercise:ex03.md]]
```

| Sintaxis | Comportamiento |
|----------|----------------|
| `[[exercise:ex03.md]]` | Card clicable con título derivado del ejemplo; abre el `.md` en el editor al hacer clic. |
| `[[exercise:ex03.md-]]` | Variante **minimizada** (menos chrome visual; solo título + acción). |

**Requisitos**:

1. El archivo `ex03.md` debe existir en **`examples/` del mismo topic** que este `main.md`.
2. El ejemplo debe tener frontmatter coherente (título de ejercicio, etc.).

### Insertar embed automáticamente al crear un ejercicio

Si usas **Nuevo ejercicio** en el sidebar y marcas la opción de añadir embed, el servidor concatena `[[exercise:exNN-archivo.md]]` al final de `main.md` **si el archivo existe** y la línea no estaba ya (ver lógica en `server.js` `POST /api/create`).

## Flujo de lectura recomendado (diseño didáctico)

1. **Contexto** en teoría: conceptos y tablas.
2. **Snippet** no ejecutable si ayuda (sintaxis).
3. **Ejemplo mínimo** en `examples/` con `example_stage: minimal`.
4. **Ejercicio** con embed `[[exercise:...]]` cuando toque práctica cerrada.

Este orden es una **recomendación**, no una regla del parser.

## Relación con la galería y el sidebar

- El árbol se obtiene con `GET /api/tree` — cada nodo topic puede tener `hasTheory` si existe `main.md`.
- La **galería** lista ejemplos por topic; la teoría es una vista separada (**Teoría**).
- Los archivos en `examples/` se listan con **orden lexicográfico** del nombre de fichero. Evita nombres como `ex01-test1.md` si quieres que `ex01.md` aparezca **antes** que otros: en orden ASCII, `ex01-test1` puede quedar por delante de `ex01` (el carácter `-` vs `.`). Prefijo consistente: `ex01.md`, `ex02.md`, … o slugs descriptivos después del número (`ex08-geometry.md`).

## Ejemplo activo en el árbol

Cuando el usuario abre un `.md` de `examples/`, el sidebar puede resaltar la fila del ejemplo activo (**`tree-example-active`** en `Sidebar.js`) para ver qué archivo está editando en ese momento. No sustituye a la teoría del topic: los topics **con** ejemplos suelen expandir/colapsar al clic; el resaltado aplica a la **fila del ejemplo**, no solo al topic.

## Errores frecuentes

| Problema | Causa probable |
|----------|----------------|
| El embed no abre nada | Nombre de archivo incorrecto o ejemplo en otro topic. |
| Markdown roto | HTML peligroso o fences sin cerrar. |
| Título duplicado | Normal si iteras; unifica `topic_title` y el `#` principal. |

## Reglas resumidas

1. **Un** `main.md` por topic.
2. Teoría en Markdown estándar; código ejecutable del curso en `examples/`.
3. Embeds `[[exercise:...]]` solo a archivos en el mismo `examples/`.
4. Mantén frases claras; usa listas numeradas para procedimientos.
5. Si cambias la convención de nombres (`ex01` vs `exercise-foo`), actualiza los embeds a mano o vuelve a generar desde la app.

## Dónde profundizar

- `GUIA_LEARN_SYSTEMS.md` en la raíz del repo — sección de teoría y embeds.
- `learnsystems-example-authoring` — detalle de ejemplos y ejercicios.
