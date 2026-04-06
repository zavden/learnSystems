---
language: cmake
mode: multi-file
entry: build/greetapp
cmake_build_dir: build
example_description: "CMake: add_library SHARED + ejecutable"
example_stage: intermediate
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
cmake_minimum_required(VERSION 3.16)
project(greetapp LANGUAGES C)

add_library(greet SHARED greet.c)
set_target_properties(greet PROPERTIES OUTPUT_NAME "greet")
target_include_directories(greet PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})

add_executable(greetapp main.c)
target_link_libraries(greetapp PRIVATE greet)
```

## @file greet.h
## @lang c
## @role header

```c
#ifndef GREET_H
#define GREET_H
const char *greet_line(void);
#endif
```

## @file greet.c
## @lang c

```c
#include "greet.h"

const char *greet_line(void) {
    return "CMake SHARED lib cargada";
}
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "greet.h"

int main(void) {
    puts(greet_line());
    return 0;
}
```
