---
topic_title: "Hello World en C"
topic_description: "Tu primer programa en C"
---

# Hello World en C

C es uno de los lenguajes mas influyentes de la historia. Es un lenguaje compilado de bajo nivel que te da control directo sobre la memoria.

## Estructura minima

```c
#include <stdio.h>

int main(void) {
    printf("Hola mundo\n");
    return 0;
}
```

## Compilar y ejecutar

```bash
gcc -Wall -O2 main.c -o program
./program
```

`-Wall` activa todas las warnings y `-O2` optimiza el codigo.
