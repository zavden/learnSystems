---
language: make
mode: multi-file
entry: app
make_flags: "-j4"
example_description: "Makefile: libutil.a con ar + ejecutable app"
example_stage: intermediate
---

## @file Makefile
## @lang makefile
## @role manifest

```makefile
CC = gcc
CFLAGS += -Wall -I.

.PHONY: all clean

all: app

util.o: util.c util.h
	$(CC) $(CFLAGS) -c util.c -o util.o

libutil.a: util.o
	ar rcs libutil.a util.o

app: main.c libutil.a
	$(CC) $(CFLAGS) -o app main.c libutil.a

clean:
	rm -f app util.o libutil.a
```

## @file util.h
## @lang c
## @role header

```c
#ifndef UTIL_H
#define UTIL_H
int double_it(int x);
#endif
```

## @file util.c
## @lang c

```c
#include "util.h"

int double_it(int x) {
    return x * 2;
}
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "util.h"

int main(void) {
    printf("Make + .a: double_it(21) = %d\n", double_it(21));
    return 0;
}
```
