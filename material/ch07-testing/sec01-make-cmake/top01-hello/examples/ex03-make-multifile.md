---
language: make
mode: multi-file
entry: demo
make_flags: "-j4"
example_description: "Make: varios .c, objetos y cabecera"
example_stage: intermediate
---

## @file Makefile
## @lang makefile
## @role manifest

```makefile
CC = gcc
CFLAGS += -Wall -Wextra -Isrc

.PHONY: all clean

all: demo

src/main.o: src/main.c src/greeter.h
	$(CC) $(CFLAGS) -c src/main.c -o src/main.o

src/greeter.o: src/greeter.c src/greeter.h
	$(CC) $(CFLAGS) -c src/greeter.c -o src/greeter.o

demo: src/main.o src/greeter.o
	$(CC) -o demo src/main.o src/greeter.o $(LDFLAGS) $(LDLIBS)

clean:
	rm -f demo src/*.o
```

## @file src/greeter.h
## @lang h
## @role header

```c
#ifndef GREETER_H
#define GREETER_H
void greet(const char *name);
#endif
```

## @file src/greeter.c
## @lang c
## @role module

```c
#include <stdio.h>
#include "greeter.h"

void greet(const char *name) {
    printf("Hola, %s (Make multifile)\n", name ? name : "mundo");
}
```

## @file src/main.c
## @lang c
## @role entry

```c
#include "greeter.h"

int main(void) {
    greet("LearnSystems");
    return 0;
}
```
