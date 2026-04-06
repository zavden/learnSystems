---
language: cmake
mode: multi-file
entry: build/msgdemo
cmake_build_dir: build
example_description: "CMake: biblioteca estatica + ejecutable"
example_stage: intermediate
---

## @file CMakeLists.txt
## @lang cmake
## @role manifest

```cmake
cmake_minimum_required(VERSION 3.16)
project(msgdemo LANGUAGES C)

add_library(msg STATIC msg.c)
add_executable(msgdemo main.c)
target_link_libraries(msgdemo PRIVATE msg)
target_include_directories(msg PUBLIC ${CMAKE_CURRENT_SOURCE_DIR})
```

## @file msg.c
## @lang c
## @role module

```c
#include <stdio.h>
#include "msg.h"

void print_message(void) {
    puts("Biblioteca estatica enlazada OK");
}
```

## @file msg.h
## @lang h
## @role header

```c
#ifndef MSG_H
#define MSG_H
void print_message(void);
#endif
```

## @file main.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include "msg.h"

int main(void) {
    printf("CMake static lib: ");
    print_message();
    return 0;
}
```
