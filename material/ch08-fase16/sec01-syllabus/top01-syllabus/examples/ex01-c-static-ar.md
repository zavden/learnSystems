---
language: c
mode: multi-file
build: gcc -c -Wall math.c -o math.o && ar rcs libcalc.a math.o && gcc -Wall main.c libcalc.a -o program
example_description: "Biblioteca estatica: ar rcs libcalc.a + enlazar"
example_stage: intermediate
---

## @file math.h
## @lang c
## @role header

```c
#ifndef MATH_H
#define MATH_H
int triple(int x);
#endif
```

## @file math.c
## @lang c

```c
#include "math.h"

int triple(int x) {
    return x * 3;
}
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "math.h"

int main(void) {
    printf("triple(7) = %d (lib estatica .a)\n", triple(7));
    return 0;
}
```
