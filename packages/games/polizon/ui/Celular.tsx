// Polizón en tiempo real en el celular. Mientras se juega: el plano a pantalla completa con la cámara sobre ti,
// el joystick a la izquierda y, a la derecha, los botones de lo que tienes cerca (usar, reportar, eliminar,
// sabotear, ducto). Se juega mejor en horizontal. En las reuniones y al final, lo mismo que Polizón por cuartos.
import { t } from '@recreo/ui'
import { distancia } from '@recreo/realtime'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ROOMS } from '../../polizon-cuartos/rules.ts'
import { name, RolesSummary, roomName, SabotageAlert, statusText, TaskBar, VoteTally } from '../../polizon-cuartos/ui/Comun.tsx'
import { Reunion } from '../../polizon-cuartos/ui/escena/Reunion.tsx'
import { TaskChallenge } from '../../polizon-cuartos/ui/Tarea.tsx'
import { ActError, Countdown, EstadoFinal, HoldToReveal, PlayerPicker, RematchBar, useAct, useBuzz } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import { BOTON_EMERGENCIA, cuartoEn, PANEL_LUCES } from '../mapa.ts'
import { ALCANCE_ELIMINAR, ALCANCE_USAR, ductoCerca } from '../rules.ts'
import type { PolizonPublic, PolizonRtPrivate } from '../views.ts'
import { Joystick } from './Joystick.tsx'
import { Lienzo } from './Lienzo.tsx'
import { MotorCelular } from './motor.ts'

/** Se vuelve a dibujar la interfaz cada `ms` (los botones dependen de dónde estás). */
function useTick(ms: number) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

function RoleCard({ priv, seats }: { priv: PolizonRtPrivate; seats: SeatInfo[] }) {
  return (
    <HoldToReveal testId="pz-rol" compacta aviso={t('polizon.verRol')}>
      {priv.role === 'polizon' ? (
        <>
          <strong>{t('polizon.rol.polizon')}</strong>
          <span>{priv.partners.length ? t('polizon.rol.companero', { nombre: priv.partners.map((i) => name(seats, i)).join(', ') }) : t('polizonRt.rol.polizonMeta')}</span>
        </>
      ) : (
        <>
          <strong>{t('polizon.rol.tripulante')}</strong>
          <span>{t('polizonRt.rol.tripulanteMeta')}</span>
        </>
      )}
    </HoldToReveal>
  )
}

/** La partida en movimiento. */
function Juego({ view, act, now, priv, pub, motor }: GameUiProps & { priv: PolizonRtPrivate; pub: PolizonPublic; motor: MotorCelular }) {
  const { busy, error, send } = useAct(act)
  const [menu, setMenu] = useState<null | 'sabotaje' | 'puertas' | 'tareas'>(null)
  useTick(150)
  const seats = seatInfo(view)
  const t0 = now()
  const yo = motor.yo
  const c = motor.ultimo
  const alive = priv.alive
  const impostor = priv.role === 'polizon'
  const sabotage = pub.sabotage
  const onMover = useCallback((x: number, y: number) => (motor.joystick = { x, y }), [motor])

  // Lo que tienes cerca.
  const tarea = yo ? priv.tasks.find((x) => !x.done && distancia(yo, x) <= ALCANCE_USAR) : undefined
  const boton = alive && yo && distancia(yo, BOTON_EMERGENCIA) <= ALCANCE_USAR + 0.4
  const luces = alive && sabotage?.kind === 'luces' && yo && distancia(yo, PANEL_LUCES) <= ALCANCE_USAR
  const cuerpo = alive && !!c?.cuerpos.length
  const presa = impostor && alive && yo && c ? c.otros.filter((o) => !o.fantasma && !priv.partners.includes(o.seat) && distancia(yo, o) <= ALCANCE_ELIMINAR).sort((a, b) => distancia(yo, a) - distancia(yo, b))[0] : undefined
  const ducto = impostor && alive && yo ? ductoCerca(yo) : null
  const aqui = yo ? cuartoEn(yo) : null
  const activa = priv.active ? priv.tasks.find((x) => x.spot === priv.active!.spot) : undefined
  const hechas = priv.tasks.filter((x) => x.done).length

  return (
    <div className="pzr-juego" data-testid="pzr-juego">
      <Lienzo motor={motor} priv={priv} pub={pub} seats={seats} aqui={aqui} />

      <div className="pzr-arriba">
        <RoleCard priv={priv} seats={seats} />
        <div className="pzr-barra">
          <TaskBar pub={pub} />
        </div>
        <button className="btn icon pzr-lista" aria-label={t('polizon.tusTareas', { n: hechas, total: priv.tasks.length })} aria-expanded={menu === 'tareas'} onClick={() => setMenu(menu === 'tareas' ? null : 'tareas')}>
          <span aria-hidden="true">{`${hechas}/${priv.tasks.length}`}</span>
        </button>
      </div>
      <p className="pzr-donde" data-testid="pzr-donde">
        {!alive ? `${t('polizon.eresFantasma')} · ` : ''}
        {aqui ? roomName(aqui) : t('polizonRt.pasillo')}
      </p>
      <div className="pzr-avisos">
        <SabotageAlert pub={pub} now={now} />
      </div>
      {menu === 'tareas' && (
        <section className="pzr-hoja" data-testid="pz-tareas">
          <h3>{t('polizon.tusTareas', { n: hechas, total: priv.tasks.length })}</h3>
          <ul className="pz-tasks">
            {priv.tasks.map((x) => (
              <li key={x.spot} className={x.done ? 'done' : ''}>
                {x.done ? '✓ ' : ''}
                {t(`polizon.tarea.${x.type}`)} · {roomName(x.room)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <Joystick onMover={onMover} />

      <div className="pzr-botones" data-testid="pzr-botones">
        {tarea && !priv.active && (
          <button className="btn primary pzr-boton" disabled={busy} onClick={() => void send({ type: 'startTask', spot: tarea.spot })}>
            {t('polizonRt.usar')}
          </button>
        )}
        {cuerpo && (
          <button className="btn danger pzr-boton" disabled={busy} onClick={() => void send({ type: 'report' })}>
            {t('polizon.reportar')}
          </button>
        )}
        {luces && (
          <button className="btn primary pzr-boton" disabled={busy} onClick={() => void send({ type: 'fixLights' })}>
            {t('polizon.arreglarLuces')}
          </button>
        )}
        {boton && (
          <button className="btn secondary pzr-boton nowrap" disabled={busy || priv.emergencyUsed || t0 < pub.emergencyReadyAt || sabotage !== null} onClick={() => void send({ type: 'emergency' })}>
            {priv.emergencyUsed ? t('polizon.emergenciaUsada') : t0 < pub.emergencyReadyAt ? t('polizon.emergenciaEn', { s: Math.ceil((pub.emergencyReadyAt - t0) / 1000) }) : t('polizon.emergencia')}
          </button>
        )}
        {impostor && alive && priv.killReadyAt !== null && (
          <button className="btn danger pzr-boton" disabled={busy || !presa || t0 < priv.killReadyAt} onClick={() => presa && void send({ type: 'kill', target: presa.seat })} data-testid="pzr-eliminar">
            {t0 < priv.killReadyAt ? `${t('polizon.eliminar')} · ${Math.ceil((priv.killReadyAt - t0) / 1000)}` : t('polizon.eliminar')}
          </button>
        )}
        {ducto && (
          <button className="btn secondary pzr-boton" disabled={busy} onClick={() => void send({ type: 'vent' })}>
            {t('polizonRt.ducto')}
          </button>
        )}
        {impostor && priv.sabotageReadyAt !== null && (
          <button
            className="btn secondary pzr-boton"
            disabled={busy || sabotage !== null || t0 < priv.sabotageReadyAt}
            aria-expanded={menu === 'sabotaje' || menu === 'puertas'}
            onClick={() => setMenu(menu === 'sabotaje' || menu === 'puertas' ? null : 'sabotaje')}
          >
            {t0 < priv.sabotageReadyAt && !sabotage ? `${t('polizon.sabotear')} · ${Math.ceil((priv.sabotageReadyAt - t0) / 1000)}` : t('polizon.sabotear')}
          </button>
        )}
      </div>

      {(menu === 'sabotaje' || menu === 'puertas') && (
        <section className="pzr-hoja derecha" data-testid="pz-sabotear">
          <div className="choices">
            {menu === 'sabotaje' ? (
              <>
                <button className="choice" disabled={busy} onClick={() => (setMenu(null), void send({ type: 'sabotage', kind: 'luces' }))}>
                  {t('polizon.sabotaje.luces')}
                </button>
                <button className="choice" disabled={busy} onClick={() => (setMenu(null), void send({ type: 'sabotage', kind: 'alarma' }))}>
                  {t('polizon.sabotaje.alarma')}
                </button>
                <button className="choice" disabled={busy} onClick={() => setMenu('puertas')}>
                  {t('polizon.sabotaje.puertas')}
                </button>
              </>
            ) : (
              ROOMS.map((r) => (
                <button key={r} className="choice" disabled={busy} onClick={() => (setMenu(null), void send({ type: 'sabotage', kind: 'puertas', room: r }))}>
                  {roomName(r)}
                </button>
              ))
            )}
          </div>
        </section>
      )}

      {priv.active && activa && (
        <div className="pzr-tarea">
          <TaskChallenge type={activa.type} spot={activa.spot} readyAt={priv.active.readyAt} now={now} busy={busy} onFinish={() => void send({ type: 'finishTask' })} />
          <button className="btn secondary" onClick={() => void send({ type: 'cancelTask' })}>
            {t('polizonRt.cerrarTarea')}
          </button>
        </div>
      )}
      <div className="pzr-error">
        <ActError error={error} />
      </div>
      <p className="pzr-girar" aria-hidden="true">
        {t('polizonRt.girar')}
      </p>
    </div>
  )
}

export function Celular(props: GameUiProps) {
  const { view, act, rematch, now, tiempoReal } = props
  const { busy, error, send } = useAct(act)
  const motor = useRef<MotorCelular>(null)
  motor.current ??= new MotorCelular()
  const match = view.match
  const pub = match?.public as PolizonPublic | undefined
  const priv = match?.private as PolizonRtPrivate | null | undefined
  useBuzz(pub?.phase === 'discussion')
  const matchId = match?.matchId
  useEffect(() => {
    if (!matchId) return
    const m = motor.current!
    m.conectar(tiempoReal, matchId)
    return () => m.desconectar()
  }, [matchId, tiempoReal])
  if (!match || !pub) return null
  const m = motor.current
  m.activo = pub.phase === 'play' && !!priv && !priv.active
  m.fantasma = !!priv && !priv.alive
  m.cerrado = pub.sabotage?.kind === 'puertas' ? pub.sabotage.room : null
  const seats = seatInfo(view)
  const alive = priv?.alive ?? false

  if (pub.phase === 'play' && priv) return <Juego {...props} priv={priv} pub={pub} motor={m} />

  return (
    <div className="screen pz-phone">
      <div className="row spread pz-arriba">
        {priv && pub.phase !== 'over' ? <RoleCard priv={priv} seats={seats} /> : <span />}
        {priv && !priv.alive && <span className="muted">{t('polizon.eresFantasma')}</span>}
        <Countdown deadline={pub.deadline} now={now} />
      </div>
      {pub.phase === 'over' && pub.winner ? (
        <EstadoFinal testId="pz-estado" texto={statusText(pub, seats)} tono={!priv ? 'neutral' : (priv.role === 'polizon') === (pub.winner.team === 'polizon') ? 'gana' : 'pierde'} />
      ) : (
        <p className="status-line" role="status" data-testid="pz-estado">
          {statusText(pub, seats)}
        </p>
      )}
      <TaskBar pub={pub} />
      {(pub.phase === 'discussion' || pub.phase === 'voting' || pub.phase === 'result') && <Reunion pub={pub} seats={seats} />}
      {pub.phase === 'discussion' && <p className="pz-honor">{alive ? t('polizon.hablenAhora') : t('polizon.honor.fantasma')}</p>}
      {pub.phase === 'voting' && priv && (
        <>
          {!alive ? (
            <p className="muted">{t('polizon.fantasmaNoVota')}</p>
          ) : priv.myVote === null ? (
            <>
              <p>{t('polizon.quienEs')}</p>
              <PlayerPicker seats={seats} choices={pub.dead.flatMap((d, i) => (!d && i !== priv.seat ? [i] : []))} disabled={busy} onPick={(target) => void send({ type: 'vote', target })} testId="pz-votar" />
              <button className="btn secondary" disabled={busy} onClick={() => void send({ type: 'vote', target: 'skip' })}>
                {t('polizon.saltar')}
              </button>
            </>
          ) : (
            <p className="muted">
              {t('polizon.votaste', {
                por: priv.myVote === 'skip' ? t('polizon.saltar') : name(seats, priv.myVote),
                n: pub.voted.filter(Boolean).length,
                total: pub.dead.filter((d) => !d).length,
              })}
            </p>
          )}
        </>
      )}
      {pub.phase === 'result' && <VoteTally pub={pub} seats={seats} />}
      {pub.phase === 'over' && <RolesSummary pub={pub} seats={seats} />}
      <ActError error={error} />
      {pub.phase === 'over' && <RematchBar view={view} rematch={rematch} />}
    </div>
  )
}

