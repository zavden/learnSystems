---
language: make
mode: multi-file
entry: hello
make_flags: "-j2"
pkg_config: zlib
example_description: "Make: pkg-config (zlib) — requiere zlib-devel"
example_stage: intermediate
---

## @file Makefile
## @lang makefile
## @role manifest

```makefile
CC = gcc
CFLAGS += -Wall
# CFLAGS/LDFLAGS vienen del entorno (pkg-config inyectado por LearnSystems)

.PHONY: all

all: hello

hello: hello.c
	$(CC) $(CFLAGS) -o hello hello.c $(LDFLAGS) $(LDLIBS)
```

## @file hello.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include <zlib.h>

int main(void) {
    printf("zlib version (pkg-config): %s\n", zlibVersion());
    return 0;
}
```
