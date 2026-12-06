// La reunión: los avatares alrededor de una mesa de vidrio en la cafetería. En la votación, una marca en quien ya votó;
// al mostrar el resultado, los votos como fichas del color de quien votó junto a su elegido (o al centro, «saltar»),
// y el expulsado sube y se desvanece.
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import type { SeatInfo } from '../../../ui/players.ts'
import type { PolizonPublic } from '../../views.ts'
import { AvatarSvg, DefsEscena } from './AvatarSvg.tsx'

const W = 640
const CX = W / 2

/** En el celular el nombre completo está en los botones de voto; en la mesa se recorta para no salirse (A-48). */
const recortar = (nombre: string) => ([...nombre].length > 9 ? `${[...nombre].slice(0, 8).join('')}…` : nombre)

const colorDe = (s?: SeatInfo) => (s?.color ? (playerColors[s.color] ?? '#ffffff') : 'rgba(255,255,255,0.5)')
const emojiDe = (s?: SeatInfo) => (s?.avatar ? (avatarEmoji[s.avatar] ?? '🙂') : '🤖')

export function Reunion({ pub, seats, principal = false }: { pub: PolizonPublic; seats: SeatInfo[]; principal?: boolean }) {
  const n = seats.length
  // En el celular el viewBox se reduce a la mitad: 26 da unos 13 px en 375 px de ancho. Al votar, la mesa se
  // achata para que los botones de voto y «Saltar voto» quepan en un iPhone SE (A-48).
  const letra = principal ? 13 : 26
  const baja = !principal && pub.phase === 'voting'
  // Achatada para que la mesa, los botones de voto y «Saltar voto» quepan en un iPhone SE con 10 jugadores (A-48).
  const H = baja ? 210 : 380
  const CY = baja ? H / 2 - 3 : H / 2 + 6
  const ry = baja ? 68 : 135
  const lugar = (i: number) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2
    return { x: CX + Math.cos(a) * 250, y: CY + Math.sin(a) * ry, a }
  }
  const votos = pub.phase === 'result' ? pub.votes : null
  const expulsado = pub.phase === 'result' ? (pub.lastEjection?.seat ?? null) : null
  const saltos = votos ? votos.flatMap((v, i) => (v === 'skip' ? [i] : [])) : []
  return (
    <svg className={`pz-reunion${principal ? ' principal' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t('polizon.reunion')}>
      <DefsEscena />
      <ellipse cx={CX} cy={CY} rx={190} ry={baja ? 50 : 92} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.14)" />
      <ellipse cx={CX} cy={CY - 6} rx={170} ry={baja ? 38 : 70} fill="url(#pz-lampara)" />
      {pub.meeting?.body != null && pub.phase === 'discussion' && (
        <AvatarSvg x={CX} y={CY} r={22} color={colorDe(seats[pub.meeting.body])} emoji={emojiDe(seats[pub.meeting.body])} variante="cuerpo" />
      )}
      {saltos.length > 0 && (
        <g>
          {saltos.map((v, k) => (
            <circle key={v} cx={CX - (saltos.length - 1) * 9 + k * 18} cy={CY - 8} r={7} fill={colorDe(seats[v])} className="pz-ficha" style={{ animationDelay: `${k * 60}ms` }} />
          ))}
          <text x={CX} y={CY + 22} textAnchor="middle" fontSize={13} fill="rgba(255,255,255,0.56)">
            {t('polizon.saltar')}
          </text>
        </g>
      )}
      {seats.map((s, i) => {
        const p = lugar(i)
        const muerto = pub.dead[i] ?? false
        const llamo = pub.meeting?.caller === i
        const fuera = expulsado === i
        return (
          <g key={i} className={fuera ? 'pz-expulsado' : undefined}>
            {llamo && <circle cx={p.x} cy={p.y} r={34} fill="none" stroke="#f2c46d" strokeWidth={2} opacity={0.8} />}
            <AvatarSvg x={p.x} y={p.y} r={26} color={colorDe(s)} emoji={emojiDe(s)} nombre={principal ? s.name : recortar(s.name)} letra={letra} variante={muerto ? 'fantasma' : 'vivo'} />
            {pub.phase === 'voting' && pub.voted[i] && (
              <g transform={`translate(${p.x + 20} ${p.y - 20})`}>
                <circle r={9} fill="#7fdcaa" />
                <path d="M-4 0 l3 3 l5 -6" fill="none" stroke="#0b1020" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        )
      })}
      {/* Las fichas, fuera del grupo de cada avatar: no se van con el expulsado. */}
      {votos &&
        seats.map((_, i) => {
          const p = lugar(i)
          const recibidos = votos.flatMap((v, j) => (v === i ? [j] : []))
          const dx = CX - p.x
          const dy = CY - p.y
          const d = Math.hypot(dx, dy) || 1
          // Arriba el nombre queda entre el avatar y la mesa: ahí las fichas empiezan más lejos.
          const desde = dy > 0 ? 62 : 44
          return recibidos.map((v, k) => (
            <circle
              key={`${i}-${v}`}
              cx={p.x + (dx / d) * (desde + k * 15)}
              cy={p.y + (dy / d) * (desde + k * 15)}
              r={7}
              fill={colorDe(seats[v])}
              className="pz-ficha"
              style={{ animationDelay: `${k * 60}ms` }}
            />
          ))
        })}
    </svg>
  )
}
