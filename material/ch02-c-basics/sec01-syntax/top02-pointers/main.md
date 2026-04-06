---
topic_title: "Punteros en C"
topic_description: "Direcciones de memoria y punteros"
---

# Punteros

Un puntero es una variable que almacena la **direccion de memoria** de otra variable.

## Operadores basicos

- `&variable` — obtiene la direccion de una variable
- `*puntero` — accede al valor apuntado (desreferencia)

```c
int x = 42;
int *p = &x;    // p apunta a x
printf("%d\n", *p); // 42
```

## Por que importan

Los punteros permiten:
- Pasar datos por referencia a funciones
- Trabajar con memoria dinamica (`malloc`/`free`)
- Crear estructuras de datos (listas, arboles)
