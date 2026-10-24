// Tu cuarto visto de cerca: piso, muebles, tu avatar y quienes están contigo, y los cuerpos.
// En el apagón todos ven el cuarto igual de oscuro, con un círculo de luz alrededor de ti: la tripulación, siluetas;
// el polizón, que sí sabe quién es quién, avatares tenues y sin nombre debajo de la oscuridad (A-08).
import { t } from '@recreo/ui'
import type { Room } from '../../rules.ts'
import type { SeatInfo } from '../../../ui/players.ts'
import { avatarEmoji, playerColors } from '@recreo/ui'
import { ARTE, PISO, tile } from './arte.ts'
import { AvatarSvg, DefsEscena } from './AvatarSvg.tsx'
import { CH, CW } from './plano.ts'

/** Lugares donde se paran las personas (el primero es el tuyo). */
const LUGARES: [number, number][] = [
  [120, 122],
  [74, 132],
  [166, 132],
  [44, 96],
  [196, 96],
  [96, 84],
  [144, 84],
  [36, 158],
  [204, 158],
  [120, 168],
]
/** Lugares de los cuerpos: a un lado, en el piso. */
const CUERPOS: [number, number][] = [
  [206, 58],
  [34, 58],
  [206, 170],
  [34, 170],
]

const colorDe = (s?: SeatInfo) => (s?.color ? (playerColors[s.color] ?? '#ffffff') : 'rgba(255,255,255,0.5)')
const emojiDe = (s?: SeatInfo) => (s?.avatar ? (avatarEmoji[s.avatar] ?? '🙂') : '🤖')

interface Props {
  room: Room
  yo: SeatInfo | undefined
  /** Quiénes ves; null durante el apagón (solo sabes cuántos). */
  otros: number[] | null
  cuantos: number
  cuerpos: number[] | null
  cuantosCuerpos: number
  seats: SeatInfo[]
  fantasma?: boolean
  /** Hay apagón: la oscuridad se dibuja para todos, aunque este asiento sí vea quién está. */
  apagon?: boolean
}

export function Cuarto({ room, yo, otros, cuantos, cuerpos, cuantosCuerpos, seats, fantasma = false, apagon = false }: Props) {
  const oscuro = otros === null || apagon
  const [mx, my] = LUGARES[0]!
  return (
    <svg className="pz-escena" viewBox={`0 0 ${CW} ${CH}`} role="img" aria-label={t('polizon.escenaCuarto', { cuarto: t(`polizon.cuarto.${room}`) })}>
      <DefsEscena />
      <defs>
        <radialGradient id="pz-linterna">
          <stop offset="0%" stopColor="#000" stopOpacity={0} />
          <stop offset="55%" stopColor="#000" stopOpacity={0.2} />
          <stop offset="100%" stopColor="#000" stopOpacity={1} />
        </radialGradient>
        <clipPath id="pz-recorte">
          <rect width={CW} height={CH} rx={14} />
        </clipPath>
      </defs>
      <g clipPath="url(#pz-recorte)">
        <rect width={CW} height={CH} fill={PISO[room]} />
        <rect width={CW} height={CH} fill="url(#pz-lampara)" />
        <g filter="url(#pz-luna)" opacity={0.9}>
          {ARTE[room].muebles.map(([n, x, y, s, rot = 0], i) => (
            <image key={i} href={tile(n)} x={x - s / 2} y={y - s / 2} width={s} height={s} transform={rot ? `rotate(${rot} ${x} ${y})` : undefined} />
          ))}
        </g>

        {Array.from({ length: cuantosCuerpos }, (_, i) => {
          const [x, y] = CUERPOS[i % CUERPOS.length]!
          const s = cuerpos?.[i]
          if (s === undefined || (oscuro && cuerpos === null)) return <AvatarSvg key={`c${i}`} x={x} y={y} r={13} variante="silueta" />
          const cuerpo = <AvatarSvg key={`c${i}`} x={x} y={y} r={14} color={colorDe(seats[s])} emoji={emojiDe(seats[s])} variante="cuerpo" />
          return oscuro ? (
            <g key={`c${i}`} opacity={0.45}>
              {cuerpo}
            </g>
          ) : (
            cuerpo
          )
        })}

        {Array.from({ length: cuantos }, (_, i) => {
          const [x, y] = LUGARES[(i + 1) % LUGARES.length]!
          const s = otros?.[i]
          if (s === undefined || otros === null) return <AvatarSvg key={`o${i}`} x={x} y={y} r={15} variante="silueta" />
          const info = seats[s]
          // Apagón y este asiento sí ve: avatar tenue, sin nombre, debajo de la misma oscuridad.
          if (oscuro)
            return (
              <g key={`o${i}`} opacity={0.45}>
                <AvatarSvg x={x} y={y} r={15} color={colorDe(info)} emoji={emojiDe(info)} />
              </g>
            )
          return <AvatarSvg key={`o${i}`} x={x} y={y} r={16} color={colorDe(info)} emoji={emojiDe(info)} nombre={info?.name} letra={10} />
        })}

        {oscuro && (
          <rect width={CW} height={CH} fill="url(#pz-linterna)" transform={`translate(${mx - CW} ${my - CH}) scale(2)`} className="pz-oscuridad" />
        )}
        <AvatarSvg x={mx} y={my} r={17} color={colorDe(yo)} emoji={emojiDe(yo)} nombre={t('sala.tu')} letra={10} yo variante={fantasma ? 'fantasma' : 'vivo'} />
      </g>
      <rect x={0.5} y={0.5} width={CW - 1} height={CH - 1} rx={14} fill="none" stroke="rgba(255,255,255,0.12)" />
    </svg>
  )
}
