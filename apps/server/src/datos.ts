// Dónde guarda sus datos el servidor. Por omisión, dentro del repo (data/ y reportes/). Con RECREO_DATOS, que pone el
// lanzador de la .app, la base y los reportes van en esa carpeta, aparte del programa, y la consola puede borrarla.
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, parse, resolve } from 'node:path'

export interface Rutas {
  db: string
  reportes: string
  /** Carpeta de datos propia, o null cuando los datos viven en el repo. */
  datos: string | null
}

export function rutas(env: NodeJS.ProcessEnv, repo: string): Rutas {
  const datos = env.RECREO_DATOS ? resolve(env.RECREO_DATOS) : null
  return {
    db: env.RECREO_DB ?? (datos ? join(datos, 'recreo.db') : join(repo, 'data/recreo.db')),
    reportes: env.RECREO_REPORTES ?? (datos ? join(datos, 'reportes') : join(repo, 'reportes')),
    datos,
  }
}

/** «Borrar los datos y cerrar» solo borra una carpeta absoluta que guarda la base, nunca la raíz ni la carpeta personal. */
export function carpetaBorrable(datos: string | null, db: string): boolean {
  if (!datos || !isAbsolute(datos)) return false
  const d = resolve(datos)
  if (d === parse(d).root || d === resolve(homedir())) return false
  return dirname(resolve(db)) === d
}
