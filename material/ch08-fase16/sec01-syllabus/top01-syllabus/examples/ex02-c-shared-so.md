---
language: c
mode: multi-file
build: gcc -fPIC -Wall -c libdemo.c -o libdemo.o && gcc -shared -o libdemo.so libdemo.o && gcc -Wall main.c -L. -ldemo -Wl,-rpath,'$ORIGIN' -o program
example_description: "Biblioteca compartida libdemo.so + -rpath $ORIGIN"
example_stage: intermediate
---

## @file libdemo.c
## @lang c

```c
#include <stdio.h>
#include "libdemo.h"

void greet(const char *name) {
    printf("Hola desde .so: %s\n", name ? name : "mundo");
}
```

## @file libdemo.h
## @lang c
## @role header

```c
#ifndef LIBDEMO_H
#define LIBDEMO_H
void greet(const char *name);
#endif
```

## @file main.c
## @lang c
## @role entry

```c
#include "libdemo.h"

int main(void) {
    greet("LearnSystems");
    return 0;
}
```
