// Arma «Plato Offline.app» sin el lanzador: corre en Linux (o en el primer paso de Actions) y deja una carpeta por tipo
// de Mac. El lanzador en Swift y el ícono .icns los pone la máquina macOS de Actions (`tools/paquete/mac/terminar.sh`).
//   node tools/paquete/mac.ts [--salida paquete] [--arch arm64|x64|ambas] [--sin-node]
// Pide la interfaz ya compilada (`pnpm build`). Sin `--sin-node`, baja el Node 24 oficial para macOS y lo comprueba
// contra SHASUMS256.txt; no lo modifica, así conserva la firma de sus autores.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'
import { APP_VERSION } from '../../packages/engine/src/version.ts'

const raiz = join(import.meta.dirname, '../..')
export const NOMBRE = 'Plato Offline'
export const ID_APP = 'local.plato-offline'
/** Node 24 pide macOS 13.5 o más nuevo. */
const MACOS_MINIMO = '13.5'

/**
 * El servidor en un solo archivo (`servidor.mjs`, con su mapa y las licencias de lo que lleva adentro). No necesita
 * `node_modules`: sus dependencias son solo JavaScript. Vite y middie solo se usan en desarrollo y se quedan fuera.
 */
export async function empaquetarServidor(dir: string): Promise<string> {
  mkdirSync(dir, { recursive: true })
  const archivo = join(dir, 'servidor.mjs')
  await build({
    entryPoints: [join(raiz, 'apps/server/src/index.ts')],
    outfile: archivo,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    sourcemap: true,
    sourcesContent: false,
    legalComments: 'linked',
    external: ['vite', '@fastify/middie', 'bufferutil', 'utf-8-validate'],
    // Algunas dependencias son CommonJS y usan `require`; en un módulo ES hay que dárselo.
    banner: { js: "import { createRequire as crearRequire } from 'node:module'; const require = crearRequire(import.meta.url);" },
    logLevel: 'warning',
  })
  return archivo
}

/** La versión más nueva de Node 24 y la suma SHA-256 de cada archivo, de nodejs.org. */
async function nodeOficial(mayor: string): Promise<{ version: string; sumas: Map<string, string> }> {
  const res = await fetch(`https://nodejs.org/dist/latest-v${mayor}.x/SHASUMS256.txt`)
  if (!res.ok) throw new Error(`No pude bajar SHASUMS256.txt de Node ${mayor} (${res.status}).`)
  const sumas = new Map<string, string>()
  for (const linea of (await res.text()).split('\n')) {
    const [suma, nombre] = linea.trim().split(/\s+/)
    if (suma && nombre) sumas.set(nombre, suma)
  }
  const version = [...sumas.keys()].map((n) => /^node-(v\d+\.\d+\.\d+)-/.exec(n)?.[1]).find(Boolean)
  if (!version) throw new Error('SHASUMS256.txt no trae la versión de Node.')
  return { version, sumas }
}

/** Baja `node-vX-darwin-<arch>.tar.gz`, revisa su SHA-256 y deja solo `bin/node` y la licencia en `destino`. */
async function ponerNode(destino: string, arch: string, version: string, sumas: Map<string, string>): Promise<void> {
  const nombre = `node-${version}-darwin-${arch}`
  const esperada = sumas.get(`${nombre}.tar.gz`)
  if (!esperada) throw new Error(`nodejs.org no tiene ${nombre}.tar.gz.`)
  const res = await fetch(`https://nodejs.org/dist/${version}/${nombre}.tar.gz`)
  if (!res.ok) throw new Error(`No pude bajar ${nombre}.tar.gz (${res.status}).`)
  const datos = Buffer.from(await res.arrayBuffer())
  const suma = createHash('sha256').update(datos).digest('hex')
  if (suma !== esperada) throw new Error(`La suma de ${nombre}.tar.gz no coincide: ${suma} en lugar de ${esperada}.`)
  const tmp = mkdtempSync(join(tmpdir(), 'plato-node-'))
  try {
    writeFileSync(join(tmp, 'node.tar.gz'), datos)
    execFileSync('tar', ['-xzf', join(tmp, 'node.tar.gz'), '-C', tmp, `${nombre}/bin/node`, `${nombre}/LICENSE`])
    mkdirSync(join(destino, 'bin'), { recursive: true })
    cpSync(join(tmp, nombre, 'bin/node'), join(destino, 'bin/node'))
    cpSync(join(tmp, nombre, 'LICENSE'), join(destino, 'LICENSE'))
    execFileSync('chmod', ['755', join(destino, 'bin/node')])
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

function infoPlist(version: string, compilacion: string): string {
  const claves: [string, string][] = [
    ['CFBundleName', NOMBRE],
    ['CFBundleDisplayName', NOMBRE],
    ['CFBundleIdentifier', ID_APP],
    ['CFBundleExecutable', NOMBRE],
    ['CFBundleIconFile', 'AppIcon'],
    ['CFBundlePackageType', 'APPL'],
    ['CFBundleShortVersionString', version],
    ['CFBundleVersion', compilacion],
    ['CFBundleDevelopmentRegion', 'es-MX'],
    ['LSMinimumSystemVersion', MACOS_MINIMO],
    ['LSApplicationCategoryType', 'public.app-category.board-games'],
  ]
  const cuerpo = claves.map(([k, v]) => `  <key>${k}</key>\n  <string>${v}</string>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${cuerpo}
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
`
}

/** Arma `<salida>/<arch>/Plato Offline.app` (sin lanzador). Devuelve la ruta de la .app. */
export async function armarApp(opts: { salida: string; arch: string; conNode: boolean; node?: { version: string; sumas: Map<string, string> } }): Promise<string> {
  const web = join(raiz, 'apps/web/dist')
  if (!existsSync(join(web, 'index.html'))) throw new Error('No hay interfaz compilada: corre «pnpm build» antes.')
  const app = join(opts.salida, opts.arch, `${NOMBRE}.app`)
  rmSync(app, { recursive: true, force: true })
  const recursos = join(app, 'Contents/Resources')
  mkdirSync(join(app, 'Contents/MacOS'), { recursive: true })
  await empaquetarServidor(join(recursos, 'servidor'))
  cpSync(web, join(recursos, 'web'), { recursive: true })
  cpSync(join(raiz, 'apps/web/public/icono-512.png'), join(recursos, 'icono-512.png'))
  cpSync(join(raiz, 'CREDITOS.md'), join(recursos, 'CREDITOS.md'))
  if (opts.conNode && opts.node) await ponerNode(join(recursos, 'node'), opts.arch, opts.node.version, opts.node.sumas)
  const compilacion = process.env.GITHUB_RUN_NUMBER ?? new Date().toISOString().slice(0, 10).replaceAll('-', '')
  writeFileSync(join(app, 'Contents/Info.plist'), infoPlist(APP_VERSION, compilacion))
  writeFileSync(join(app, 'Contents/PkgInfo'), 'APPL????')
  return app
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { salida: { type: 'string', default: 'paquete' }, arch: { type: 'string', default: 'ambas' }, 'sin-node': { type: 'boolean', default: false } } })
  const salida = resolve(raiz, values.salida)
  const archs = values.arch === 'ambas' ? ['arm64', 'x64'] : [values.arch]
  if (archs.some((a) => a !== 'arm64' && a !== 'x64')) throw new Error('--arch es arm64, x64 o ambas.')
  const conNode = !values['sin-node']
  const mayor = readFileSync(join(raiz, '.nvmrc'), 'utf8').trim().replace(/^v/, '').split('.')[0] ?? '24'
  const node = conNode ? await nodeOficial(mayor) : undefined
  for (const arch of archs) {
    const app = await armarApp({ salida, arch, conNode, ...(node ? { node } : {}) })
    console.log(`Listo: ${app}${node ? ` (Node ${node.version})` : ' (sin Node)'}`)
  }
  writeFileSync(join(salida, 'version.txt'), `${APP_VERSION}\n`)
}
