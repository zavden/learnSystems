---
topic_title: "Structs e Interfaces en Go"
topic_description: "Tipos compuestos y polimorfismo en Go"
---

# Structs e Interfaces

Go no tiene clases. En su lugar usa **structs** para agrupar datos y **interfaces** para definir comportamiento.

## Structs

```go
type Person struct {
    Name string
    Age  int
}
```

Los metodos se definen fuera del struct:

```go
func (p Person) Greet() string {
    return fmt.Sprintf("Hola, soy %s", p.Name)
}
```

## Interfaces

Una interfaz define un conjunto de metodos. Cualquier tipo que implemente esos metodos satisface la interfaz — **implicitamente**, sin `implements`.

```go
type Greeter interface {
    Greet() string
}
```

## Ejercicios

[[exercise:ex03.md]]
