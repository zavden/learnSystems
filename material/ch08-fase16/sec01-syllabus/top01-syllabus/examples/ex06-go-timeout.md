---
language: go
mode: multi-file
timeout_ms: 20000
example_description: "Go: espera 12s — requiere timeout_ms > 10s (defecto del servidor)"
example_stage: intermediate
---

## @file go.mod
## @lang mod
## @role manifest

```mod
module learn.example/slowdemo

go 1.22
```

## @file main.go
## @lang go
## @role entry

```go
package main

import (
	"fmt"
	"time"
)

func main() {
	fmt.Println("Esperando 12s (prueba de timeout_ms en frontmatter)...")
	time.Sleep(12 * time.Second)
	fmt.Println("Listo: si ves esto, timeout_ms fue suficiente.")
}
```
