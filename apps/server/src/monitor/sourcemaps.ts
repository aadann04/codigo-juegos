// Traduce las pilas de los celulares (código compilado y minificado) a los archivos fuente, con los
// source maps que deja `pnpm build` en apps/web/dist/assets. Usa SourceMap de Node: sin dependencias.
import { existsSync, readFileSync } from 'node:fs'
import { SourceMap } from 'node:module'
import { join } from 'node:path'

const maps = new Map<string, SourceMap | null>()

function mapFor(assetsDir: string, file: string): SourceMap | null {
  if (maps.has(file)) return maps.get(file) ?? null
  const path = join(assetsDir, `${file}.map`)
  // Solo nombres de archivo de assets, sin rutas: el cliente no elige qué se lee del disco. Lo que no
  // existe no se guarda, para que nombres inventados por un cliente no llenen la caché (A-58).
  if (!/^[\w.-]+\.js$/.test(file) || !existsSync(path)) return null
  let map: SourceMap | null = null
  try {
    map = new SourceMap(JSON.parse(readFileSync(path, 'utf8')))
  } catch {
    map = null
  }
  maps.set(file, map)
  return map
}

/** «../../../packages/games/cuatro/ui/Celular.tsx» → «packages/games/cuatro/ui/Celular.tsx». */
function cleanSource(source: string): string {
  return source.replace(/^(?:\.\.\/|\.\/|webpack:\/\/\/?|file:\/\/)+/, '').replace(/^.*?\/(apps|packages)\//, '$1/')
}

// Chrome: «at fn (http://192.168.1.5:8080/assets/index-abc.js:1:2345)». Safari y Firefox: «fn@http://…/assets/index-abc.js:1:2345».
const FRAME = /(https?:\/\/[^\s)]+?\/assets\/([\w.-]+\.js)):(\d+):(\d+)/g

export function translateStack(stack: string, assetsDir: string): string {
  return stack.replace(FRAME, (whole, _url: string, file: string, line: string, col: string) => {
    const map = mapFor(assetsDir, file)
    if (!map) return `${file}:${line}:${col}`
    const origin = map.findOrigin(Number(line), Number(col)) as { fileName?: string; lineNumber?: number; columnNumber?: number; name?: string }
    if (!origin.fileName) return `${file}:${line}:${col}`
    return `${cleanSource(origin.fileName)}:${origin.lineNumber}:${origin.columnNumber}${origin.name ? ` (${origin.name})` : ''}`
  })
}

/** Para las pruebas: olvida los mapas ya leídos. */
export function clearSourceMapCache(): void {
  maps.clear()
}

/** Para las pruebas: cuántos archivos hay en la caché. */
export function sourceMapCacheSize(): number {
  return maps.size
}
