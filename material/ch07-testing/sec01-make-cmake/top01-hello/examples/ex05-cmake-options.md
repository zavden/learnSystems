---
language: cmake
mode: multi-file
entry: build/greet
cmake_build_dir: build
cmake_args: -D CMAKE_BUILD_TYPE=Debug -D EXTRA=99 -D SHOW_TAG=ON
example_description: "CMake: cmake_args (-D EXTRA, SHOW_TAG, build type)"
example_stage: intermediate
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
cmake_minimum_required(VERSION 3.16)
project(greet_opt LANGUAGES C)

set(EXTRA 0 CACHE STRING "Valor pasado con -D EXTRA=")
option(SHOW_TAG "Imprimir prefijo [cmake_args]" ON)

add_executable(greet main.c)

target_compile_definitions(greet PRIVATE EXTRA_VALUE=${EXTRA})
if(SHOW_TAG)
  target_compile_definitions(greet PRIVATE SHOW_TAG=1)
else()
  target_compile_definitions(greet PRIVATE SHOW_TAG=0)
endif()

if(CMAKE_BUILD_TYPE STREQUAL "Debug")
  target_compile_definitions(greet PRIVATE BUILD_DEBUG=1)
endif()
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>

#ifndef EXTRA_VALUE
#define EXTRA_VALUE 0
#endif

int main(void) {
#if SHOW_TAG
    printf("[cmake_args] ");
#endif
#ifdef BUILD_DEBUG
    printf("Debug ");
#endif
    printf("EXTRA_VALUE=%d\n", EXTRA_VALUE);
    return 0;
}
```
