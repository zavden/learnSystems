---
language: cmake
mode: multi-file
entry: build/hello
cmake_build_dir: build
example_description: "Ejemplo CMake minimo (C)"
example_stage: minimal
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
cmake_minimum_required(VERSION 3.16)
project(hello_c LANGUAGES C)
add_executable(hello hello.c)
```

## @file hello.c
## @lang c
## @role entry

```c
#include <stdio.h>

int main(void) {
    printf("Hello from CMake: ch07-testing\n");
    return 0;
}
```
