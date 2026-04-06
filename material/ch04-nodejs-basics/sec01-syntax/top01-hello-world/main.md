---
topic_title: "Hello World en Node.js"
topic_description: "Tu primer programa en Node.js"
---

# Hello World en Node.js

Node.js es un runtime de JavaScript fuera del navegador. Usa el motor V8 de Chrome y es ideal para servidores, scripts y herramientas de linea de comando.

## Estructura minima

```javascript
console.log('Hola mundo');
```

Si, es asi de simple. Node.js ejecuta JavaScript directamente.

## Ejecutar

```bash
node index.js
```

## Modulos

Node.js soporta dos sistemas de modulos:
- **ESM** (moderno): `import/export` con `"type": "module"` en `package.json`
- **CommonJS** (clasico): `require/module.exports`

Recomendamos usar ESM para codigo nuevo.
