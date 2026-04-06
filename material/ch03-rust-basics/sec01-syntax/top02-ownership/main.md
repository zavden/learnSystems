---
topic_title: "Ownership en Rust"
topic_description: "El sistema de ownership de Rust"
---

# Ownership

Ownership es el concepto central de Rust. Cada valor tiene exactamente un **dueño**. Cuando el dueño sale del scope, el valor se libera.

## Las tres reglas

1. Cada valor tiene un unico dueño
2. Solo puede haber un dueño a la vez
3. Cuando el dueño sale del scope, se llama a `drop`

## Move vs Copy

Los tipos simples (enteros, floats, bools) implementan `Copy` — se copian automaticamente. Los tipos complejos (`String`, `Vec`) se **mueven**:

```rust
let s1 = String::from("hola");
let s2 = s1; // s1 se MUEVE a s2, s1 ya no es valido
```

## Borrowing

Para acceder sin transferir ownership, usa **referencias**:

```rust
let s = String::from("hola");
let len = calcular_len(&s); // s se presta, no se mueve
```
