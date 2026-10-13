// Polizón en tiempo real en el celular. Mientras se juega: el plano a pantalla completa con la cámara sobre ti,
// el joystick a la izquierda y, a la derecha, los botones de lo que tienes cerca (usar, reportar, eliminar,
// sabotear, ducto). Se juega mejor en horizontal. En las reuniones y al final, lo mismo que Polizón por cuartos.
import { t } from '@recreo/ui'
import { distancia } from '@recreo/realtime'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ROOMS } from '../../polizon-cuartos/rules.ts'
import { name, RolesSummary, roomName, SabotageAlert, statusText, TaskBar, VoteTally } from '../../polizon-cuartos/ui/Comun.tsx'
import { Reunion } from '../../polizon-cuartos/ui/escena/Reunion.tsx'
import { Acciones, faltan, fraccion, RespuestaAccion } from '../../polizon-cuartos/ui/Acciones.tsx'
import { TaskChallenge } from '../../polizon-cuartos/ui/Tarea.tsx'
import { ActError, Countdown, EstadoFinal, HoldToReveal, PlayerPicker, RematchBar, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo, type SeatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import { BOTON_EMERGENCIA, cuartoEn, PANEL_LUCES } from '../mapa.ts'
import { EMERGENCY_DELAY_MS } from '../../polizon-cuartos/nucleo.ts'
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
  const { busy, error, send } = useAct(act, view.match?.seq)
  const [menu, setMenu] = useState<null | 'sabotaje' | 'puertas' | 'tareas' | 'eliminar' | 'ducto'>(null)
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
  const puedeEliminar = !!presa && priv.killReadyAt !== null && t0 >= priv.killReadyAt
  // Lo que puede hacer el polizón en la hoja; sin nada que hacer, `undefined` y sale el mismo texto para todos.
  const opciones = (): ReactNode => {
    if (!impostor) return undefined
    if (menu === 'eliminar') {
      if (!alive || priv.killReadyAt === null || t0 >= priv.killReadyAt) return undefined
      return <p>{t('polizon.eliminarEn', { s: faltan(t0, priv.killReadyAt) })}</p>
    }
    if (menu === 'sabotaje' || menu === 'puertas') {
      if (sabotage || priv.sabotageReadyAt === null) return undefined
      if (t0 < priv.sabotageReadyAt) return <p>{t('polizon.sabotearEn', { s: faltan(t0, priv.sabotageReadyAt) })}</p>
      return (
        <div className="choices" data-testid="pz-sabotear">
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
      )
    }
    return undefined
  }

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

      {/* La misma barra para todos los roles: ver Acciones.tsx. */}
      <Acciones
        className="pzr-botones"
        usar={
          luces
            ? { luces: true, disponible: !busy, onClick: () => void send({ type: 'fixLights' }) }
            : {
                disponible: !busy && !!tarea && !priv.active,
                // Primero se detiene (aunque el pulgar siga en el joystick) y luego empieza la tarea (A-18).
                onClick: () => tarea && (motor.detener(), void send({ type: 'startTask', spot: tarea.spot })),
              }
        }
        reportar={{ disponible: !busy && cuerpo, onClick: () => void send({ type: 'report' }) }}
        reunion={{
          usada: priv.emergencyUsed,
          disponible: !busy && !!boton && !priv.emergencyUsed && t0 >= pub.emergencyReadyAt && sabotage === null,
          espera: boton && !priv.emergencyUsed ? fraccion(t0, pub.emergencyReadyAt, EMERGENCY_DELAY_MS) : null,
          onClick: () => void send({ type: 'emergency' }),
        }}
        // Eliminar, Sabotear y Ducto se ven igual para todos (A-01). Si el polizón puede eliminar o usar el ducto,
        // actúa al tocar; si no, sale la misma hoja que a cualquiera.
        eliminar={{
          disponible: !busy,
          expandido: menu === 'eliminar',
          onClick: () => (puedeEliminar && presa ? (setMenu(null), void send({ type: 'kill', target: presa.seat })) : setMenu(menu === 'eliminar' ? null : 'eliminar')),
        }}
        sabotear={{
          disponible: !busy,
          expandido: menu === 'sabotaje' || menu === 'puertas',
          onClick: () => setMenu(menu === 'sabotaje' || menu === 'puertas' ? null : 'sabotaje'),
        }}
        ducto={{
          disponible: !busy,
          expandido: menu === 'ducto',
          onClick: () => (ducto ? (setMenu(null), void send({ type: 'vent' })) : setMenu(menu === 'ducto' ? null : 'ducto')),
        }}
      />

      {(menu === 'eliminar' || menu === 'ducto' || menu === 'sabotaje' || menu === 'puertas') && (
        <RespuestaAccion className="pzr-hoja derecha" onCerrar={() => setMenu(null)}>
          {opciones()}
        </RespuestaAccion>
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
  const { busy, error, send } = useAct(act, view.match?.seq)
  const motor = useRef<MotorCelular>(null)
  motor.current ??= new MotorCelular()
  const match = view.match
  const pub = match?.public as PolizonPublic | undefined
  const priv = match?.private as PolizonRtPrivate | null | undefined
  useBuzz(pub?.phase === 'discussion')
  // Durante la partida el celular no suena (delataría una tarea o una eliminación); solo el voto, en la reunión.
  useSonido(priv?.myVote != null, 'voto')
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
  // Al empezar una reunión el joystick se desmonta con el dedo puesto (nunca llega el «soltar»): se suelta aquí,
  // para que al volver a jugar el personaje no camine solo (A-16).
  if (pub.phase !== 'play') m.joystick = { x: 0, y: 0 }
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

