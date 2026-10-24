// La escuela de noche vista desde arriba: 11 cuartos con sus muebles, los pasillos de cada puerta y, según la pantalla,
// tu cuarto, los vecinos que puedes tocar, tu trayecto de 3 s, los ductos y los sabotajes.
// En la pantalla principal nunca lleva personas: solo el plano, los sabotajes y las puertas cerradas.
import { t } from '@recreo/ui'
import { useEffect, useRef } from 'react'
import type { Sabotage } from '../../rules.ts'
import type { Room } from '../../rules.ts'
import { ARTE, PISO, PISO_PASILLO, tile } from './arte.ts'
import { shortName } from '../Comun.tsx'
import { AvatarSvg, DefsEscena } from './AvatarSvg.tsx'
import { ALTO, ANCHO, camino, CUARTOS, DUCTOS, G, PUERTAS, pathDe, rect, celdaRect, PASILLO_LIBRE, type Punto } from './plano.ts'

export interface Salida {
  room: Room
  vent: boolean
  locked: boolean
}

export interface Trayecto {
  desde: Room | null
  hasta: Room
  ducto: boolean
  /** Lo que falta para llegar, en ms. */
  ms: number
}

interface Props {
  principal?: boolean
  actual?: Room | null
  salidas?: Salida[]
  onIr?: (room: Room, ducto: boolean) => void
  yo?: { color: string; emoji: string; trayecto: Trayecto | null }
  sabotaje?: Sabotage | null
  /** La tripulación durante el apagón: el plano se oscurece. */
  apagado?: boolean
  ductos?: boolean
  /** En el celular: cuartos que deben verse; el plano se acerca a ellos en lugar de mostrar la escuela entera. */
  enfoque?: Room[]
  testId?: string
}

/** Recorte del plano que muestra los cuartos de `enfoque` con aire alrededor, sin quedar más angosto que 5:4. */
function recorte(enfoque: Room[] | undefined): string {
  if (!enfoque?.length) return `0 0 ${ANCHO} ${ALTO}`
  const rs = enfoque.map(rect)
  let x0 = Math.min(...rs.map((r) => r.x)) - G
  let y0 = Math.min(...rs.map((r) => r.y)) - G
  let x1 = Math.max(...rs.map((r) => r.x + r.w)) + G
  let y1 = Math.max(...rs.map((r) => r.y + r.h)) + G
  const minW = (y1 - y0) * 1.25
  if (x1 - x0 < minW) {
    const c = (x0 + x1) / 2
    x0 = c - minW / 2
    x1 = c + minW / 2
  }
  // Dentro del plano.
  const w = Math.min(ANCHO, x1 - x0)
  const h = Math.min(ALTO, y1 - y0)
  x0 = Math.max(0, Math.min(ANCHO - w, x0))
  y0 = Math.max(0, Math.min(ALTO - h, y0))
  // Franja libre arriba para «Estás en». Las salidas van en su propia franja, debajo del plano (A-49).
  const arriba = 64
  return `${Math.round(x0)} ${Math.round(y0 - arriba)} ${Math.round(w)} ${Math.round(h + arriba)}`
}

const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Candado({ x, y, s = 1 }: Punto & { s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className="pz-candado">
      <circle r={17} fill="rgba(40,10,18,0.85)" />
      <path d="M-6 -2 v-5 a6 6 0 0 1 12 0 v5" fill="none" stroke="#ff7a7a" strokeWidth={2.4} strokeLinecap="round" />
      <rect x={-8.5} y={-2} width={17} height={12} rx={3} fill="#ff7a7a" />
    </g>
  )
}

/** Tu avatar recorriendo el pasillo. SMIL toma el tiempo desde que se creó el SVG, así que se arranca a mano. */
function EnCamino({ ruta, ms, color, emoji }: { ruta: Punto[]; ms: number; color: string; emoji: string }) {
  const ref = useRef<SVGAnimateMotionElement>(null)
  useEffect(() => {
    ref.current?.beginElement()
  }, [])
  return (
    <g>
      <AvatarSvg x={0} y={0} r={32} color={color} emoji={emoji} yo />
      <animateMotion ref={ref} begin="indefinite" dur={`${Math.max(0.2, ms / 1000)}s`} fill="freeze" path={pathDe(ruta)} />
    </g>
  )
}

function Muebles({ room }: { room: Room }) {
  const r = rect(room)
  return (
    <g filter="url(#pz-luna)" opacity={0.9}>
      {ARTE[room].muebles.map(([n, x, y, s, rot = 0], i) => (
        <image key={i} href={tile(n)} x={r.x + x - s / 2} y={r.y + y - s / 2} width={s} height={s} transform={rot ? `rotate(${rot} ${r.x + x} ${r.y + y})` : undefined} />
      ))}
    </g>
  )
}

export function Escuela({ principal = false, actual = null, salidas = [], onIr, yo, sabotaje = null, apagado = false, ductos = false, enfoque, testId }: Props) {
  const vecinos = new Map(salidas.filter((s) => !s.vent).map((s) => [s.room, s]))
  const cerrado = sabotaje?.kind === 'puertas' ? sabotaje.room : null
  const alarma = sabotaje?.kind === 'alarma'
  // En el celular, 35 da 13 px o más con el recorte más ancho en 375 px (A-49).
  const tam = principal ? 26 : 35
  const libre = celdaRect(PASILLO_LIBRE)
  const trayecto = yo?.trayecto ?? null
  const ruta = trayecto && trayecto.desde ? camino(trayecto.desde, trayecto.hasta, trayecto.ducto) : null
  const destino = trayecto ? rect(trayecto.hasta) : null
  return (
    <svg
      className={`pz-escuela${principal ? ' principal' : ''}${apagado ? ' apagado' : ''}`}
      viewBox={recorte(enfoque)}
      role="img"
      aria-label={principal ? t('polizon.mapaSinPersonas') : t('polizon.mapa')}
      data-testid={testId}
    >
      <DefsEscena />
      {/* Pasillos: cada uno es una puerta real. */}
      <rect x={libre.x} y={libre.y} width={libre.w} height={libre.h} rx={18} fill={PISO_PASILLO} opacity={0.8} />
      {PUERTAS.map((p) => (
        <g key={`${p.a}-${p.b}`}>
          <path d={pathDe(p.puntos)} fill="none" stroke={PISO_PASILLO} strokeWidth={G * 0.78} strokeLinejoin="round" strokeLinecap="round" />
          <path d={pathDe(p.puntos)} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={G * 0.78} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      ))}

      {CUARTOS.map((room) => {
        const r = rect(room)
        const esActual = room === actual
        const salida = vecinos.get(room)
        const tocable = !!salida && !salida.locked && !!onIr
        const nombre = shortName(room)
        return (
          <g
            key={room}
            className={`pz-cuarto${esActual ? ' actual' : ''}${salida ? ' vecino' : ''}${tocable ? ' tocable' : ''}`}
            onClick={tocable ? () => onIr!(room, false) : undefined}
            aria-hidden="true"
          >
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill={PISO[room]} />
            <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill="url(#pz-lampara)" />
            <Muebles room={room} />
            <rect x={r.x + 0.5} y={r.y + 0.5} width={r.w - 1} height={r.h - 1} rx={18} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={1} />
            {(room === 'radio' || room === 'laboratorio') && alarma && <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} className="pz-alarma" />}
            {room === cerrado && <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} fill="rgba(255,122,122,0.12)" stroke="rgba(255,122,122,0.55)" strokeWidth={2} />}
            {salida && <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} className="pz-borde-vecino" />}
            {esActual && <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={18} className="pz-borde-actual" />}
            <text x={r.x + 16} y={r.y + 16 + tam * 0.8} fontSize={tam} fontWeight={600} className="pz-etiqueta" fill={esActual ? '#f2c46d' : salida ? '#ffffff' : 'rgba(255,255,255,0.72)'}>
              {nombre}
            </text>
          </g>
        )
      })}

      {ductos &&
        DUCTOS.map((d) => {
          const a = rect(d.a)
          const b = rect(d.b)
          return (
            <path
              key={`${d.a}-${d.b}`}
              d={pathDe([
                { x: a.x + a.w - 26, y: a.y + a.h - 26 },
                { x: b.x + b.w - 26, y: b.y + b.h - 26 },
              ])}
              className="pz-ducto"
            />
          )
        })}

      {cerrado &&
        PUERTAS.filter((p) => p.a === cerrado || p.b === cerrado).map((p) => {
          const punta = p.a === cerrado ? p.puntos[0]! : p.puntos[p.puntos.length - 1]!
          return <Candado key={`${p.a}-${p.b}`} x={punta.x} y={punta.y} s={principal ? 1.3 : 1.4} />
        })}

      {apagado && <rect x={0} y={0} width={ANCHO} height={ALTO} fill="#03040c" opacity={0.62} pointerEvents="none" />}

      {yo && (actual || trayecto) && (
        <g className="pz-yo">
          {ruta && <path d={pathDe(ruta)} className="pz-ruta" />}
          {ruta && trayecto && !quieto() ? (
            <EnCamino key={`${trayecto.desde}-${trayecto.hasta}`} ruta={ruta} ms={trayecto.ms} color={yo.color} emoji={yo.emoji} />
          ) : (
            (() => {
              const r = destino ?? rect(actual!)
              return <AvatarSvg x={r.x + r.w / 2} y={r.y + r.h / 2 + 12} r={32} color={yo.color} emoji={yo.emoji} yo />
            })()
          )}
        </g>
      )}
    </svg>
  )
}
