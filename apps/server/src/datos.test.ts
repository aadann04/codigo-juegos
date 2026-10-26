import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { carpetaBorrable, rutas } from './datos.ts'

describe('rutas de datos', () => {
  it('sin variables, todo queda en el repo y no hay carpeta que borrar', () => {
    const r = rutas({}, '/repo')
    expect(r).toEqual({ db: join('/repo', 'data/recreo.db'), reportes: join('/repo', 'reportes'), datos: null })
    expect(carpetaBorrable(r.datos, r.db)).toBe(false)
  })

  it('con RECREO_DATOS, la base y los reportes van en esa carpeta y se puede borrar', () => {
    const r = rutas({ RECREO_DATOS: '/Users/ana/Library/Application Support/Plato Offline' }, '/repo')
    expect(r.db).toBe('/Users/ana/Library/Application Support/Plato Offline/recreo.db')
    expect(r.reportes).toBe('/Users/ana/Library/Application Support/Plato Offline/reportes')
    expect(carpetaBorrable(r.datos, r.db)).toBe(true)
  })

  it('nunca borra la raíz, la carpeta personal ni una carpeta que no guarda la base', () => {
    expect(carpetaBorrable('/', '/recreo.db')).toBe(false)
    expect(carpetaBorrable(homedir(), join(homedir(), 'recreo.db'))).toBe(false)
    expect(carpetaBorrable('/datos', '/otra/recreo.db')).toBe(false)
    expect(carpetaBorrable('datos', 'datos/recreo.db')).toBe(false)
    const r = rutas({ RECREO_DATOS: '/datos', RECREO_DB: '/otra/recreo.db' }, '/repo')
    expect(carpetaBorrable(r.datos, r.db)).toBe(false)
  })
})
