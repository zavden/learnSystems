---
language: c
mode: multi-file
build: gcc -Wall sleepdemo.c -o program
timeout_ms: 20000
example_description: "C: sleep(12) — mismo criterio de timeout que ex06-go-timeout"
example_stage: intermediate
---

## @file sleepdemo.c
## @lang c
## @role entry

```c
#include <stdio.h>
#include <unistd.h>

int main(void) {
    puts("sleep(12) en curso...");
    fflush(stdout);
    sleep(12);
    puts("Fin sleep.");
    return 0;
}
```
