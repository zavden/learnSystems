---
language: c
mode: multi-file
build: gcc -fPIC -Wall -shared plugin.c -o libplugin.so && gcc -Wall main.c -ldl -o program
example_description: "dlopen/dlsym de libplugin.so (plugin.c)"
example_stage: intermediate
---

## @file plugin.c
## @lang c

```c
int plugin_value(void) {
    return 42;
}
```

## @file main.c
## @lang c
## @role entry

```c
#include <dlfcn.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
    void *h = dlopen("./libplugin.so", RTLD_NOW);
    if (!h) {
        fprintf(stderr, "dlopen: %s\n", dlerror());
        return 1;
    }
    int (*fn)(void) = (int (*)(void))dlsym(h, "plugin_value");
    if (!fn) {
        fprintf(stderr, "dlsym: %s\n", dlerror());
        dlclose(h);
        return 1;
    }
    printf("plugin_value() = %d\n", fn());
    dlclose(h);
    return 0;
}
```
