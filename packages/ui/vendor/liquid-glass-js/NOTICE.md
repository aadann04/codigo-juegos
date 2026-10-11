# liquid-glass-js en Plato Offline

- Origen: https://github.com/dashersw/liquid-glass-js, commit `78cb6ccb0b` (11 de junio de 2025, el único del repositorio). No está en npm.
- Licencia: MIT (ver `LICENSE`), comprobada en el archivo y en la API de GitHub el 11 de octubre de 2026.
- Archivos copiados: `container.js`, `glass.css`, `LICENSE` y `README.md`. No se copiaron `button.js` (dibuja su propio texto), la demo ni los controles.
- Cambios en `container.js` (los permite la licencia MIT):
  1. Una línea al principio que importa `html2canvas` instalado con pnpm. El original lo espera como variable global cargada desde un CDN, y Plato Offline funciona sin internet.
  2. `export { Container }` al final, para importarlo como módulo.
- `container.d.ts` son tipos propios del proyecto.
- Se usa solo desde `packages/ui/kit/VidrioLiquido.tsx`, en diferido y solo en la pantalla principal.
