---
language: go
mode: multi-file
example_description: "Modulo minimo: go.mod + main (prueba de multi-file)"
example_stage: intermediate
---

## @file go.mod
## @lang mod
## @role manifest

```mod
module learn.example/test1

go 1.22
```

## @file main.go
## @lang go
## @role entry

```go
package main

import "fmt"

func main() {
	fmt.Println("Hello from test1")
}
```
