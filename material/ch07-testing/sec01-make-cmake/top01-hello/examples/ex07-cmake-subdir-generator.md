---
language: cmake
mode: multi-file
entry: build/app
cmake_build_dir: build
cmake_generator: Unix Makefiles
example_description: "CMake: add_subdirectory + generador Unix Makefiles"
example_stage: intermediate
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
cmake_minimum_required(VERSION 3.16)
project(subdemo LANGUAGES C)

add_subdirectory(lib)

add_executable(app main.c)
target_link_libraries(app PRIVATE tiny)
```

## @file lib/CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
add_library(tiny STATIC tiny.c)
target_include_directories(tiny PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
```

## @file lib/tiny.h
## @lang h
## @role header

```c
#ifndef TINY_H
#define TINY_H
void tiny_hello(void);
#endif
```

## @file lib/tiny.c
## @lang c
## @role module

```c
#include <stdio.h>
#include "tiny.h"

void tiny_hello(void) {
    puts("add_subdirectory + static lib OK");
}
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "tiny.h"

int main(void) {
    printf("CMake [-G Unix Makefiles]: ");
    tiny_hello();
    return 0;
}
```
