---
language: make
mode: multi-file
entry: hello
make_flags: "-j4"
example_description: "Ejemplo Make minimo (gcc)"
example_stage: minimal
---

## @file Makefile
## @lang makefile
## @role manifest

```makefile
CC = gcc
CFLAGS += -Wall -O2

.PHONY: all
all: hello

hello: hello.c
	$(CC) $(CFLAGS) -o hello hello.c
```

## @file hello.c
## @lang c
## @role entry

```c
#include <stdio.h>

int main(void) {
    printf("Hello from Make: ch07-testing\n");
    return 0;
}
```
