// Deja junto a cada archivo de texto de la interfaz compilada su versión comprimida (.br y .gz), para que el servidor
// mande lo que mide `tools/peso.ts` y no el original (A-39). Solo usa zlib de Node: nada que compilar.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const dist = join(import.meta.dirname, '../apps/web/dist')
const TEXTO = /\.(?:html|js|css|svg|json|webmanifest|txt)$/

let archivos = 0
let antes = 0
let despues = 0
function recorrer(dir: string): void {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre)
    if (statSync(ruta).isDirectory()) recorrer(ruta)
    else if (TEXTO.test(nombre)) {
      const datos = readFileSync(ruta)
      const br = brotliCompressSync(datos, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: datos.length } })
      writeFileSync(`${ruta}.br`, br)
      writeFileSync(`${ruta}.gz`, gzipSync(datos, { level: 9 }))
      archivos++
      antes += datos.length
      despues += br.length
    }
  }
}
recorrer(dist)
console.log(`Comprimí ${archivos} archivos de la interfaz: ${(antes / 1024).toFixed(0)} KB → ${(despues / 1024).toFixed(0)} KB con brotli.`)
