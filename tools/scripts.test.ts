// Lo que se puede revisar aquí de los scripts de arranque (caffeinate y PowerShell solo existen en la Mac y en
// Windows): que pidan también la pantalla encendida.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const script = (nombre: string) => readFileSync(join(import.meta.dirname, '../scripts', nombre), 'utf8')

describe('scripts de arranque', () => {
  it('los .cmd de Windows no escriben rutas sin comillas dentro de un bloque entre paréntesis (A-40)', () => {
    // cmd expande %…% de todo el bloque antes de correrlo: una ruta con «)» (como «…main (1)\…») lo cierra antes.
    const malas: string[] = []
    for (const nombre of ['windows-setup.cmd', 'windows-start.cmd', 'windows-env.cmd']) {
      let nivel = 0
      script(nombre)
        .split(/\r?\n/)
        .forEach((linea, i) => {
          const sinComillas = linea.replace(/"[^"]*"/g, '""')
          if (nivel > 0 && /\becho\b/i.test(sinComillas) && /%(RECREO_ROOT|PORTABLE|DL|USERPROFILE|LOCALAPPDATA|CD|~dp0)[^%]*%/i.test(sinComillas)) malas.push(`${nombre}:${i + 1}: ${linea.trim()}`)
          nivel += (sinComillas.match(/\(\s*$/) ? 1 : 0) - (/^\s*\)/.test(sinComillas) ? 1 : 0)
        })
    }
    expect(malas).toEqual([])
  })


  it('mac-start.sh evita que la Mac duerma y que se apague la pantalla (caffeinate -d, A-05)', () => {
    expect(script('mac-start.sh')).toMatch(/exec caffeinate -di node /)
  })
})

describe.skipIf(process.platform === 'win32')('mac-start.sh con programas de mentira', () => {
  it('si falla la instalación tras actualizar, la vez siguiente vuelve a instalar y compilar en vez de arrancar con lo viejo (A-24)', () => {
    const t = mkdtempSync(join(tmpdir(), 'recreo-mac-start-'))
    try {
      const repo = join(t, 'repo')
      const bin = join(t, 'bin')
      const log = join(t, 'llamadas.log')
      mkdirSync(join(repo, 'scripts'), { recursive: true })
      mkdirSync(bin)
      mkdirSync(join(t, 'nvm'))
      copyFileSync(join(import.meta.dirname, '../scripts/mac-start.sh'), join(repo, 'scripts/mac-start.sh'))
      writeFileSync(join(repo, '.nvmrc'), '24\n')
      writeFileSync(join(t, 'nvm/nvm.sh'), 'nvm() { return 0; }\n')
      const programa = (nombre: string, cuerpo: string) => {
        writeFileSync(join(bin, nombre), `#!/usr/bin/env bash\n${cuerpo}\n`)
        chmodSync(join(bin, nombre), 0o755)
      }
      // node: dice su versión o «arranca» el servidor; pnpm: install falla si existe el archivo «falla-install».
      programa('node', `if [ "$1" = "-p" ]; then echo 24; else echo "node $*" >> "${log}"; fi`)
      programa('curl', 'exit 0')
      programa('pnpm', `echo "pnpm $*" >> "${log}"
if [ "$1" = "install" ] && [ -f "${t}/falla-install" ]; then echo "ERR_PNPM_FETCH_404"; exit 1; fi
if [ "$1" = "install" ]; then mkdir -p node_modules; fi
if [ "$1" = "build" ]; then mkdir -p apps/web/dist && touch apps/web/dist/index.html; fi`)
      // Sin la configuración de git de quien corre la prueba (firmas, negociación de push).
      const git = (cwd: string, ...args: string[]) =>
        execFileSync('git', ['-c', 'user.name=p', '-c', 'user.email=p@p', '-c', 'commit.gpgsign=false', '-c', 'push.negotiate=false', ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
      // Un repositorio con un compilado bueno de su versión actual, y en «origin» una versión más nueva.
      git(t, 'init', '-q', '--bare', '-b', 'main', 'origen.git')
      git(repo, 'init', '-q', '-b', 'main')
      git(repo, 'add', '-A')
      git(repo, 'commit', '-qm', 'uno')
      git(repo, 'remote', 'add', 'origin', join(t, 'origen.git'))
      git(repo, 'push', '-q', 'origin', 'HEAD:refs/heads/main')
      git(repo, 'branch', '-q', '--set-upstream-to=origin/main')
      mkdirSync(join(repo, 'node_modules'))
      mkdirSync(join(repo, 'apps/web/dist'), { recursive: true })
      writeFileSync(join(repo, 'apps/web/dist/index.html'), '')
      writeFileSync(join(repo, 'node_modules/.plato-compilado'), git(repo, 'rev-parse', 'HEAD'))
      const otra = join(t, 'otra')
      git(t, 'clone', '-q', '-b', 'main', join(t, 'origen.git'), otra)
      writeFileSync(join(otra, 'nuevo.txt'), 'dos')
      git(otra, 'add', '-A')
      git(otra, 'commit', '-qm', 'dos')
      git(otra, 'push', '-q', 'origin', 'HEAD:main')

      const correr = () => {
        writeFileSync(log, '')
        const r = spawnSync('bash', [join(repo, 'scripts/mac-start.sh')], {
          cwd: repo,
          encoding: 'utf8',
          env: { PATH: `${bin}:${process.env.PATH}`, HOME: t, NVM_DIR: join(t, 'nvm'), RECREO_NO_BROWSER: '1' },
        })
        return { codigo: r.status, salida: r.stdout + r.stderr, llamadas: readFileSync(log, 'utf8') }
      }
      // 1. Trae la versión nueva y la instalación falla: avisa en español y no arranca.
      writeFileSync(join(t, 'falla-install'), '')
      const uno = correr()
      expect(uno.codigo, uno.salida).not.toBe(0)
      expect(uno.salida).toContain('No se pudo instalar')
      expect(uno.llamadas).not.toContain('node ')
      // 2. Ya no hay nada que traer, pero lo instalado es viejo: instala y compila otra vez antes de arrancar.
      rmSync(join(t, 'falla-install'))
      const dos = correr()
      expect(dos.codigo, dos.salida).toBe(0)
      expect(dos.llamadas).toMatch(/pnpm install[\s\S]*pnpm build[\s\S]*node .*index\.ts/)
      // 3. Todo al día: arranca directo.
      const tres = correr()
      expect(tres.llamadas).not.toContain('pnpm')
      expect(tres.llamadas).toContain('node ')
      expect(existsSync(join(repo, 'nuevo.txt'))).toBe(true)
    } finally {
      rmSync(t, { recursive: true, force: true })
    }
  }, 60_000)
})

// En Windows, el pedido para no suspenderse va en un PowerShell hijo. Aquí no hay Windows: si hay PowerShell (pwsh,
// o el que diga RECREO_PWSH), se corre el mismo comando con una SetThreadExecutionState de mentira.
const pwsh = process.env.RECREO_PWSH ?? (spawnSync('sh', ['-c', 'command -v pwsh'], { encoding: 'utf8' }).stdout ?? '').trim()

describe.skipIf(!pwsh)('windows-run.mjs con PowerShell', () => {
  const comando = (devuelve: number) => {
    const cuerpo = /const KEEP_AWAKE = \[([\s\S]*?)\]\.join\('; '\)/.exec(script('windows-run.mjs'))![1]!
    const partes = new Function(`return [${cuerpo}]`)() as string[]
    const falsa = `Add-Type -Namespace Recreo -Name Energia -MemberDefinition 'public static uint SetThreadExecutionState(uint f) { System.Console.Out.WriteLine("llamado con " + f); return ${devuelve}; }'`
    return partes.map((p) => (p.includes('DllImport') ? falsa : p)).join('; ')
  }
  const correr = (devuelve: number) => spawnSync(pwsh, ['-NoProfile', '-NonInteractive', '-Command', comando(devuelve)], { input: '', encoding: 'utf8', timeout: 60_000 })

  it('pide que no se suspenda ni se apague la pantalla (0x80000003) y, si Windows no acepta, termina con código 1 (A-13)', () => {
    const acepta = correr(1)
    expect(acepta.stdout, acepta.stderr).toContain('llamado con 2147483651')
    expect(acepta.status).toBe(0)
    const rechaza = correr(0)
    expect(rechaza.status).toBe(1)
  }, 120_000)
})
