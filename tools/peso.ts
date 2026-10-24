// Mide la carga inicial del celular (lo que pide /play antes de entrar a un juego) y falla si pasa de 300 KB
// comprimidos. Cuenta el HTML, el JS y el CSS de index.html y la letra que usa el español (Inter latina).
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
  for (const m of css.matchAll(/url\(\/?([^)]*inter-latin-wght[^)]*\.woff2)\)/g)) fuentes.add(m[1]!.replace(/^\.\//, ''))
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
if (fuentes.size === 0) console.log('Aviso: no encontré la letra Inter en el CSS de entrada.')
if (kb(total) > LIMITE_KB) {
  console.error('La carga inicial pasa del límite: carga en diferido lo que no se usa al entrar.')
  process.exit(1)
}

// Peso de cada juego: lo que baja al entrar (su interfaz, su escena y su arte), sin lo que ya trajo la carga inicial.
// Topes del estilo nuevo (23 de octubre, punto de partida): 600 KB comprimidos en el celular y 2.5 MB en la pantalla
// principal. Hoy el celular y la pantalla principal bajan los mismos archivos (lo que cambia es cuánto se dibuja), así
// que cuenta el tope menor. Se suman también las importaciones en diferido de las librerías (por ejemplo los dos
// motores de PixiJS, aunque solo se use uno): es el peor caso.
const TOPE_JUEGO_KB = 600
const grafo = JSON.parse(readFileSync(join(import.meta.dirname, '../node_modules/.peso/grafo.json'), 'utf8')) as Record<
  string,
  { entrada: string | null; imports: string[]; dinamicos: string[]; extras: string[] }
>
/** Archivos que baja algo: sus importaciones, y las que pide en diferido si `diferidas(archivo)`. No entra a `fuera`. */
const cerradura = (inicio: string[], diferidas: (a: string) => boolean, fuera = new Set<string>()) => {
  const vistos = new Set<string>()
  const pila = [...inicio]
  while (pila.length) {
    const a = pila.pop()!
    if (vistos.has(a) || fuera.has(a)) continue
    vistos.add(a)
    const n = grafo[a]
    if (n) pila.push(...n.imports, ...(diferidas(a) ? n.dinamicos : []), ...n.extras)
  }
  return vistos
}
const inicial = cerradura([...archivos].filter((a) => a.endsWith('.js')), () => false)
const pesoDe = (a: string) => (/\.(?:js|css|svg|json)$/.test(a) ? gzipSync(readFileSync(join(dist, a))).length : readFileSync(join(dist, a)).length)
let pasados = 0
console.log('Peso de cada juego al entrar (comprimido, sin la carga inicial):')
for (const [archivo, n] of Object.entries(grafo).sort(([a], [b]) => a.localeCompare(b))) {
  const juego = n.entrada?.match(/packages\/games\/([^/]+)\/ui\/index\.ts$/)?.[1]
  if (!juego) continue
  // Cuentan las cargas en diferido del propio juego (su escena) y las internas de las librerías que pide (los motores
  // de PixiJS), no las del kit compartido (el fondo 3D de la pantalla principal no es del juego).
  const delJuego = (a: string) => a === archivo || /\/packages\/games\/([^/]+)\//.exec(grafo[a]?.entrada ?? '')?.[1] === juego || !!grafo[a]?.entrada?.includes('/node_modules/')
  const propios = [...cerradura([archivo], delJuego, inicial)]
  const kbJuego = kb(propios.reduce((s, a) => s + pesoDe(a), 0))
  const marca = kbJuego > TOPE_JUEGO_KB ? '  ← pasa del tope' : ''
  if (marca) pasados++
  console.log(`  ${kbJuego.toFixed(1).padStart(6)} KB  ${juego} (${propios.length} archivos)${marca}`)
}
if (pasados) {
  console.error(`Hay juegos que pasan de ${TOPE_JUEGO_KB} KB comprimidos: carga en diferido o aligera su arte.`)
  process.exit(1)
}
