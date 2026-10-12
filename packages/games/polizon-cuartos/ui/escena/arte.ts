// Arte de cada cuarto: muebles de Kenney «Top-down Shooter» (CC0, ver CREDITOS.md), recoloreados con luz de luna por el
// filtro de Escuela.tsx para que encajen en docs/GUIA-VISUAL.md. El piso es un tono de la paleta de noche.
// Las medidas van en unidades del cuarto (240 × 190): centro, tamaño y giro de cada mueble.
// Este archivo solo lo importa la interfaz de Polizón, que se carga en diferido: el arte no pesa en la carga inicial.
import type { Room } from '../../rules.ts'
import t103 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_103.png'
import t105 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_105.png'
import t107 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_107.png'
import t129 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_129.png'
import t130 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_130.png'
import t134 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_134.png'
import t156 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_156.png'
import t157 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_157.png'
import t159 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_159.png'
import t182 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_182.png'
import t183 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_183.png'
import t186 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_186.png'
import t213 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_213.png'
import t235 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_235.png'
import t238 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_238.png'
import t289 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_289.png'
import t296 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_296.png'
import t297 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_297.png'
import t316 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_316.png'
import t317 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_317.png'
import t318 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_318.png'
import t321 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_321.png'
import t322 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_322.png'
import t323 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_323.png'
import t324 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_324.png'
import t343 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_343.png'
import t344 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_344.png'
import t345 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_345.png'
import t359 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_359.png'
import t400 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_400.png'
import t401 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_401.png'
import t402 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_402.png'
import t474 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_474.png'
import t475 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_475.png'
import t476 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_476.png'
import t477 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_477.png'
import t480 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_480.png'
import t482 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_482.png'
import t501 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_501.png'
import t502 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_502.png'
import t503 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_503.png'
import t506 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_506.png'
import t507 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_507.png'
import t508 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_508.png'
import t509 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_509.png'
import t511 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_511.png'
import t528 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_528.png'
import t529 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_529.png'
import t532 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_532.png'
import t536 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_536.png'
import t537 from '@recreo/ui/assets/kenney/top-down-shooter/tiles/tile_537.png'

const TILE: Record<number, string> = { 103: t103, 105: t105, 107: t107, 129: t129, 130: t130, 134: t134, 156: t156, 157: t157, 159: t159, 182: t182, 183: t183, 186: t186, 213: t213, 235: t235, 238: t238, 289: t289, 296: t296, 297: t297, 316: t316, 317: t317, 318: t318, 321: t321, 322: t322, 323: t323, 324: t324, 343: t343, 344: t344, 345: t345, 359: t359, 400: t400, 401: t401, 402: t402, 474: t474, 475: t475, 476: t476, 477: t477, 480: t480, 482: t482, 501: t501, 502: t502, 503: t503, 506: t506, 507: t507, 508: t508, 509: t509, 511: t511, 528: t528, 529: t529, 532: t532, 536: t536, 537: t537 }
export const tile = (n: number): string => TILE[n] ?? ''

/** Mueble: mosaico, centro (x, y), tamaño y giro en grados. */
export type Mueble = [tile: number, x: number, y: number, s: number, rot?: number]

export interface ArteCuarto {
  /** Mosaico de Kenney del piso original (no se dibuja; queda como referencia). */
  piso: number
  muebles: Mueble[]
}

/** Tono del piso de cada cuarto: variaciones suaves de la paleta, para distinguirlos sin romper la noche. */
export const PISO: Record<Room, string> = {
  cafeteria: '#1f2547',
  patio: '#15302f',
  gimnasio: '#2a2244',
  radio: '#1a2340',
  enfermeria: '#1b2a45',
  bodega: '#262035',
  direccion: '#272040',
  biblioteca: '#23203f',
  laboratorio: '#172a3d',
  luz: '#1c1d33',
  arte: '#2b1f42',
}

/** Cada cuarto se reconoce por sus muebles. */
export const ARTE: Record<Room, ArteCuarto> = {
  cafeteria: {
    piso: 12,
    muebles: [
      [321, 36, 30, 52], [322, 88, 30, 52], [297, 206, 32, 52],
      [506, 84, 118, 62], [528, 84, 74, 34], [528, 84, 162, 34, 180], [528, 40, 118, 34, 270], [528, 128, 118, 34, 90],
      [506, 192, 128, 50], [529, 192, 92, 30], [529, 192, 164, 30, 180],
    ],
  },
  patio: {
    piso: 1,
    muebles: [[182, 52, 58, 80], [183, 196, 140, 84], [235, 196, 42, 40], [238, 56, 150, 36], [235, 128, 160, 30], [134, 136, 40, 36]],
  },
  gimnasio: {
    piso: 13,
    muebles: [[400, 64, 96, 62], [401, 120, 96, 62], [402, 176, 96, 62], [316, 40, 160, 30], [317, 204, 36, 30], [316, 210, 160, 26]],
  },
  radio: {
    piso: 11,
    muebles: [[501, 60, 34, 60], [502, 120, 34, 60], [503, 180, 34, 60], [536, 120, 92, 40, 180], [532, 60, 146, 58], [537, 190, 146, 44], [324, 214, 96, 36]],
  },
  enfermeria: {
    piso: 10,
    muebles: [[103, 48, 96, 70], [105, 120, 96, 70], [107, 192, 96, 70], [134, 214, 28, 36], [323, 40, 160, 44], [529, 120, 160, 30, 180]],
  },
  bodega: {
    piso: 5,
    muebles: [[129, 40, 40, 60], [130, 98, 36, 44], [156, 190, 50, 66, 12], [157, 56, 142, 50, -8], [129, 182, 150, 58], [316, 124, 150, 40], [130, 140, 90, 36, 20]],
  },
  direccion: {
    piso: 96,
    muebles: [[477, 120, 30, 46], [480, 88, 72, 64], [482, 152, 72, 64], [511, 210, 112, 38], [474, 56, 158, 64], [475, 120, 158, 64], [476, 184, 158, 64], [134, 26, 26, 34]],
  },
  biblioteca: {
    piso: 42,
    muebles: [[507, 54, 26, 64], [508, 118, 26, 64], [509, 182, 26, 64], [506, 82, 118, 58], [529, 82, 80, 30], [529, 82, 156, 30, 180], [506, 176, 118, 58], [529, 176, 80, 30], [529, 176, 156, 30, 180]],
  },
  laboratorio: {
    piso: 7,
    muebles: [[321, 36, 30, 54], [322, 90, 30, 54], [323, 144, 30, 54], [324, 204, 30, 54], [159, 120, 116, 96], [528, 64, 150, 30, 180], [528, 176, 150, 30, 180]],
  },
  luz: {
    piso: 86,
    muebles: [[324, 40, 30, 54], [324, 96, 30, 54], [296, 172, 36, 58], [359, 112, 128, 74], [318, 206, 150, 40], [318, 36, 154, 36]],
  },
  arte: {
    piso: 46,
    muebles: [[343, 64, 104, 64], [344, 128, 104, 64], [345, 192, 104, 64], [506, 128, 104, 52], [213, 48, 156, 40], [289, 196, 34, 40], [186, 40, 36, 40]],
  },
}

/** Piso de los pasillos. */
export const PISO_PASILLO = '#141a33'
