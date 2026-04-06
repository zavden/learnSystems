---
topic_title: "Async/Await en Node.js"
topic_description: "Programacion asincrona con promesas"
---

# Async/Await

Node.js es inherentemente asincrono. La forma moderna de manejar operaciones asincronas es con `async/await`.

## Promesas

Una promesa representa un valor que puede estar disponible ahora, en el futuro, o nunca:

```javascript
const promise = fetch('https://api.example.com/data');
const response = await promise;
```

## async/await

`async` marca una funcion como asincrona. `await` pausa la ejecucion hasta que la promesa se resuelve:

```javascript
async function getData() {
    const res = await fetch(url);
    const data = await res.json();
    return data;
}
```

## Patrones comunes

- `Promise.all([...])` — ejecutar en paralelo
- `Promise.allSettled([...])` — ejecutar en paralelo, no falla si una falla
- `for await...of` — iterar sobre streams
