---
topic_title: "Hello World en Go"
topic_description: "Tu primer programa en Go"
---

# Hello World

Go es un lenguaje compilado creado por Google. Es simple, rapido y tiene concurrencia como ciudadano de primera clase.

## Estructura minima

Todo programa en Go necesita:

1. Declarar el paquete `main`
2. Importar los paquetes que necesita
3. Definir la funcion `main()`

```go
package main

import "fmt"

func main() {
    fmt.Println("Hola mundo")
}
```

## Compilar y ejecutar

Go compila a un binario nativo, pero `go run` compila y ejecuta en un solo paso:

```bash
go run main.go
```

## Ejercicios

Prueba los siguientes ejemplos:

[[exercise:ex01.md]]
