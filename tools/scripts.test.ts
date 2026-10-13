// Lo que se puede revisar aquí de los scripts de arranque (caffeinate y PowerShell solo existen en la Mac y en
// Windows): que pidan también la pantalla encendida.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const script = (nombre: string) => readFileSync(join(import.meta.dirname, '../scripts', nombre), 'utf8')

describe('scripts de arranque', () => {
  it('mac-start.sh evita que la Mac duerma y que se apague la pantalla (caffeinate -d, A-05)', () => {
    expect(script('mac-start.sh')).toMatch(/exec caffeinate -di node /)
  })
})
