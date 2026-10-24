// Piezas de interfaz que comparten los juegos: reloj, elegir jugador, tarjeta secreta, marcador y revancha.
import type { Ack, ClientView } from '@recreo/engine'
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import { Celebracion, tocar, type Sonido, type Tono } from '@recreo/ui/kit'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { SeatInfo } from './players.ts'

/**
 * Manda acciones con un solo envío a la vez y guarda el último motivo de rechazo. `seq` es la secuencia de la
 * partida que muestra la vista: si cambia (por ejemplo, la jugada entró y la confirmación se perdió en un corte),
 * la espera ya no importa y los controles se liberan en el acto, sin el «Sin conexión» que llegaría a los 5 s; y
 * si el corte ya había puesto «Sin conexión», se quita: la partida siguió (A-33).
 */
export function useAct(act: (action: unknown) => Promise<Ack>, seq?: number) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const envio = useRef(0)
  const pendiente = useRef(false)
  useEffect(() => {
    setError((e) => (e === 'conexion.sinConexion' ? null : e))
    if (!pendiente.current) return
    envio.current++
    pendiente.current = false
    setBusy(false)
  }, [seq])
  async function send(action: unknown): Promise<boolean> {
    const mio = ++envio.current
    pendiente.current = true
    setBusy(true)
    const r = await act(action)
    if (mio !== envio.current) return r.ok
    pendiente.current = false
    setError(r.ok ? null : (r.reason ?? 'error.desconocido'))
    setBusy(false)
    return r.ok
  }
  return { busy, error, send, clear: () => setError(null) }
}

/** Vibración corta cuando algo pasa a ser cierto (por ejemplo, empieza tu turno). Solo Android. */
export function useBuzz(on: boolean): void {
  const was = useRef(on)
  useEffect(() => {
    if (on && !was.current) navigator.vibrate?.(120)
    was.current = on
  }, [on])
}

/**
 * Toca un sonido cuando `on` pasa de falso a cierto (no al montar: quien recarga no oye lo que ya pasó). El kit
 * decide si suena aquí: lo de todos solo en la pantalla principal y lo propio solo en el celular.
 */
export function useSonido(on: boolean, sonido: Sonido): void {
  const was = useRef(on)
  useEffect(() => {
    if (on && !was.current) tocar(sonido)
    was.current = on
  }, [on, sonido])
}

/** Toca un sonido cada vez que `n` sube (por ejemplo, tareas hechas). */
export function useSonidoAlSubir(n: number, sonido: Sonido): void {
  const prev = useRef(n)
  useEffect(() => {
    if (n > prev.current) tocar(sonido)
    prev.current = n
  }, [n, sonido])
}

/** Se vuelve a dibujar cada `ms` mientras `active`; sirve a los relojes. */
function useTick(active: boolean, ms = 250): void {
  const [, set] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [active, ms])
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Cuenta regresiva hasta `deadline` (hora del servidor). En los últimos 10 s se marca. */
export function Countdown({ deadline, now, size = 'md', label }: { deadline: number | null; now: () => number; size?: 'md' | 'lg'; label?: string }) {
  useTick(deadline !== null)
  if (deadline === null) return null
  const left = deadline - now()
  return (
    <span className={`countdown countdown-${size}${left <= 10_000 ? ' countdown-low' : ''}`} role="timer" aria-label={label ?? t('reloj.quedan', { tiempo: formatClock(left) })}>
      {formatClock(left)}
    </span>
  )
}

export function Avatar({ seat }: { seat: SeatInfo }) {
  return (
    <span className="seat-avatar" style={{ '--player': seat.color ? playerColors[seat.color] : 'rgba(255,255,255,0.4)' } as CSSProperties} aria-hidden="true">
      <span>{seat.avatar ? (avatarEmoji[seat.avatar] ?? '🙂') : '🤖'}</span>
    </span>
  )
}

/** Nombre con su animal: cada jugador se distingue por forma, no solo por color. */
export function SeatName({ seat, note }: { seat: SeatInfo; note?: ReactNode }) {
  return (
    <span className="seat-name">
      <Avatar seat={seat} />
      <span>{seat.name}</span>
      {note && <span className="seat-note">{note}</span>}
    </span>
  )
}

/** Botones grandes con los jugadores que se pueden elegir. */
export function PlayerPicker({ seats, choices, onPick, disabled, selected, testId }: { seats: SeatInfo[]; choices: number[]; onPick: (seat: number) => void; disabled?: boolean; selected?: number | null; testId?: string }) {
  return (
    <div className="player-picker" data-testid={testId}>
      {choices.map((i) => {
        const s = seats[i]
        if (!s) return null
        return (
          <button key={i} className={`pick-player${selected === i ? ' picked' : ''}`} disabled={disabled} onClick={() => onPick(i)} aria-pressed={selected === i}>
            <SeatName seat={s} />
          </button>
        )
      })}
    </div>
  )
}

/**
 * Tarjeta secreta: se ve solo mientras se mantiene presionada, para que el vecino no la lea. `compacta` la vuelve
 * un botón chico (con el texto `aviso`) que muestra la tarjeta flotando debajo, sin mover lo demás de la pantalla.
 */
export function HoldToReveal({ children, testId, compacta = false, aviso, onCambio }: { children: ReactNode; testId?: string; compacta?: boolean; aviso?: string; onCambio?: (shown: boolean) => void }) {
  const [shown, setShown] = useState(false)
  // `onCambio` sirve para dejar un espejo de lo secreto que se está mostrando (lo revisan las E2E).
  const cambia = (v: boolean) => {
    setShown(v)
    onCambio?.(v)
  }
  const show = () => cambia(true)
  const hide = () => cambia(false)
  return (
    <button
      type="button"
      className={`hold-card${compacta ? ' compacta' : ''}${shown ? ' shown' : ''}`}
      data-testid={testId}
      onPointerDown={show}
      onPointerUp={hide}
      onPointerLeave={hide}
      onPointerCancel={hide}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && show()}
      onKeyUp={hide}
      onBlur={hide}
      onContextMenu={(e) => e.preventDefault()}
      aria-live="polite"
    >
      {compacta ? (
        <>
          <span className="hold-hint">{aviso ?? t('tarjeta.mantener')}</span>
          {shown && <span className="hold-content hold-flotante">{children}</span>}
        </>
      ) : (
        // La tarjeta se voltea; el secreto solo existe en la página mientras se sostiene.
        <span className="hold-giro">
          <span className="hold-cara frente">
            <span className="hold-hint">{t('tarjeta.mantener')}</span>
          </span>
          <span className="hold-cara reverso">{shown && <span className="hold-content">{children}</span>}</span>
        </span>
      )}
    </button>
  )
}

/** Marcador ordenado de mayor a menor. */
export function Scoreboard({ seats, scores, title, unit }: { seats: SeatInfo[]; scores: number[]; title?: string; unit?: string }) {
  const order = scores.map((v, i) => [i, v] as const).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  const best = order[0]?.[1]
  return (
    <section className="scoreboard" aria-label={title ?? t('marcador.titulo')}>
      <h3>{title ?? t('marcador.titulo')}</h3>
      <ol>
        {order.map(([i, v]) => {
          const s = seats[i]
          if (!s) return null
          return (
            <li key={i} className={v === best ? 'leader' : ''}>
              <SeatName seat={s} />
              <strong>
                {v}
                {unit ? ` ${unit}` : ''}
              </strong>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

/** Barra de fin de partida en el celular: revancha (cuando todos la piden, empieza). */
export function RematchBar({ view, rematch }: { view: ClientView; rematch: () => Promise<Ack> }) {
  const match = view.match
  if (!match || match.seat === null) return null
  const asked = view.me ? match.rematch.includes(view.me.deviceId) : false
  return (
    <div className="bottom-bar">
      <button className="btn primary" disabled={asked} onClick={() => void rematch()}>
        {asked ? t('partida.revanchaPedida') : t('partida.revancha')}
      </button>
    </div>
  )
}

/**
 * Línea de estado al terminar: el resultado con su celebración. Conserva `role="status"` y el `testId` de la línea
 * de estado normal. `tono`: «gana» si ganó tu lado, «pierde» si no, «neutral» para empates y espectadores.
 */
export function EstadoFinal({ texto, tono, particulas, testId }: { texto: string; tono: Tono; particulas?: boolean; testId?: string }) {
  return (
    <div role="status" data-testid={testId}>
      <Celebracion titulo={texto} tono={tono} particulas={particulas} />
    </div>
  )
}

/** Mensaje de error de la última acción. */
export function ActError({ error }: { error: string | null }) {
  return error ? (
    <p className="error" role="alert">
      {t(error)}
    </p>
  ) : null
}
