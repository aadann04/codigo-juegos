// Mide la carga inicial del celular (lo que pide /play antes de entrar a un juego) y falla si pasa de 300 KB
// comprimidos. Cuenta el HTML, el JS y el CSS de index.html y la letra que usa el español (Fredoka latina).
// Las interfaces y el arte de cada juego no cuentan: se cargan en diferido.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const LIMITE_KB = 300
const dist = join(import.meta.dirname, '../apps/web/dist')
const html = readFileSync(join(dist, 'index.html'), 'utf8')
const kb = (bytes: number) => bytes / 1024

const archivos = new Set<string>(['index.html'])
for (const m of html.matchAll(/(?:src|href)="\/([^"]+\.(?:js|css))"/g)) archivos.add(m[1]!)

// Letras: el CSS de entrada las nombra; el navegador solo baja la que cubre los caracteres del texto.
const fuentes = new Set<string>()
for (const f of [...archivos].filter((a) => a.endsWith('.css'))) {
  const css = readFileSync(join(dist, f), 'utf8')
  for (const m of css.matchAll(/url\(\/?([^)]*fredoka-latin-wght[^)]*\.woff2)\)/g)) fuentes.add(m[1]!.replace(/^\.\//, ''))
}

let total = 0
const filas: [string, number][] = []
for (const a of archivos) {
  const size = gzipSync(readFileSync(join(dist, a))).length
  total += size
  filas.push([a, size])
}
for (const f of fuentes) {
  const size = readFileSync(join(dist, f)).length // woff2 ya viene comprimido
  total += size
  filas.push([f, size])
}

for (const [a, s] of filas.sort((x, y) => y[1] - x[1])) console.log(`  ${kb(s).toFixed(1).padStart(6)} KB  ${a}`)
console.log(`Carga inicial del celular: ${kb(total).toFixed(1)} KB comprimidos (límite ${LIMITE_KB} KB)`)
if (fuentes.size === 0) console.log('Aviso: no encontré la letra Fredoka en el CSS de entrada.')
if (kb(total) > LIMITE_KB) {
  console.error('La carga inicial pasa del límite: carga en diferido lo que no se usa al entrar.')
  process.exit(1)
}
