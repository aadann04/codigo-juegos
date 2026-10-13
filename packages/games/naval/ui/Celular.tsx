// El celular de Batalla naval. Al colocar: tu flota en el tablero (tocar un barco lo escoge, tocar una casilla lo
// lleva ahí, tocarlo otra vez lo gira), «Al azar» y «Listo». Al disparar: el mar del rival con tus tiros, y tu flota
// solo mientras sostienes «Ver mi flota» (de reojo, los dos celulares se ven igual). Al final, las dos flotas.
import { t } from '@recreo/ui'
import { useEffect, useState } from 'react'
import { ActError, EstadoFinal, HoldToReveal, RematchBar, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import type { Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { barcoEn, girarBarco, moverBarco } from '../colocacion.ts'
import { other, SIZE, type Ship } from '../rules.ts'
import type { NavalPrivate, NavalPublic } from '../views.ts'
import { estadoTexto, ultimaSalva } from './Estado.tsx'
import { Mar, type BarcoDibujo } from './Mar.tsx'
import { Tableros } from './Publica.tsx'

const sinPos = (ships: Ship[]) => ships.map(({ x, y, horizontal }) => ({ x, y, horizontal }))

function Colocar({ priv, listoRival, nombreRival, busy, send }: { priv: NavalPrivate; listoRival: boolean; nombreRival: string; busy: boolean; send: (a: unknown) => Promise<boolean> }) {
  const [borrador, setBorrador] = useState<Ship[] | null>(null)
  const [elegido, setElegido] = useState<number | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // «Al azar» trae otra flota del servidor: el borrador se descarta (por contenido: cada vista trae otro arreglo).
  const flotaServidor = JSON.stringify(priv.ships)
  useEffect(() => setBorrador(null), [flotaServidor])
  const ships = borrador ?? priv.ships
  const tocar = (c: Casilla) => {
    setAviso(null)
    const aqui = barcoEn(ships, c)
    if (aqui >= 0 && aqui === elegido) {
      const g = girarBarco(ships, aqui)
      return g ? setBorrador(g) : setAviso(t('naval.noCabe'))
    }
    if (aqui >= 0) return setElegido(aqui)
    if (elegido === null) return setAviso(t('naval.escogeBarco'))
    const m = moverBarco(ships, elegido, c)
    return m ? setBorrador(m) : setAviso(t('naval.noCabe'))
  }
  const listo = async () => {
    if (borrador && !(await send({ type: 'place', ships: sinPos(borrador) }))) return
    await send({ type: 'ready' })
  }
  const barcos: BarcoDibujo[] = ships.map((b, i) => ({ ...b, clase: i === elegido && !priv.ready ? 'elegido' : 'propio' }))
  if (priv.ready) {
    return (
      <>
        <Mar etiqueta={t('naval.tuFlota')} testId="naval-flota" barcos={barcos} />
        <p className="muted center-text">{listoRival ? t('naval.empieza') : t('naval.esperandoA', { nombre: nombreRival })}</p>
      </>
    )
  }
  return (
    <>
      <Mar etiqueta={t('naval.tuFlota')} testId="naval-flota" barcos={barcos} tocable={() => !busy} onCasilla={tocar} />
      <p className="muted center-text" role="status">
        {aviso ?? t('naval.comoColocar')}
      </p>
      <div className="bottom-bar">
        <button className="btn" disabled={busy} onClick={() => void send({ type: 'random' })}>
          {t('naval.alAzar')}
        </button>
        <button className="btn primary" disabled={busy} onClick={() => void listo()}>
          {t('naval.listo')}
        </button>
      </div>
    </>
  )
}

function Disparar({ priv, pub, busy, send }: { priv: NavalPrivate; pub: NavalPublic; busy: boolean; send: (a: unknown) => Promise<boolean> }) {
  const [elegidas, setElegidas] = useState<Casilla[]>([])
  // Al cambiar de turno se limpia la mira.
  useEffect(() => setElegidas([]), [pub.volleys])
  const rival = pub.fleets[other(priv.seat) as 0 | 1]
  const mia = pub.fleets[priv.seat as 0 | 1]
  const tirado = new Set(rival.incoming.map((s) => s.y * SIZE + s.x))
  const k = (c: Casilla) => c.y * SIZE + c.x
  const tocar = (c: Casilla) =>
    setElegidas((e) => (e.some((x) => k(x) === k(c)) ? e.filter((x) => k(x) !== k(c)) : priv.shots === 1 ? [c] : e.length < priv.shots ? [...e, c] : e))
  const listo = priv.myTurn && elegidas.length === priv.shots
  return (
    <>
      <Mar
        etiqueta={t('naval.marRival')}
        testId="naval-mira"
        tiros={rival.incoming}
        salva={pub.volleys}
        barcos={rival.sunk.map((b) => ({ ...b, clase: 'hundido' }))}
        elegidas={elegidas}
        tocable={(c) => priv.myTurn && !busy && !tirado.has(k(c))}
        onCasilla={tocar}
      />
      <p className="muted center-text num">{t('naval.aFlote', { n: mia.afloat, total: priv.ships.length })}</p>
      <HoldToReveal compacta testId="naval-ver-flota" aviso={t('naval.verFlota')}>
        <Mar etiqueta={t('naval.tuFlota')} barcos={priv.ships.map((b) => ({ ...b, clase: 'propio' }))} tiros={mia.incoming} salva={pub.volleys} />
      </HoldToReveal>
      <div className="bottom-bar">
        <button className="btn primary" data-testid="naval-disparar" disabled={!listo || busy} onClick={() => void send({ type: 'fire', shots: elegidas })}>
          {priv.shots > 1 ? t('naval.dispararN', { n: priv.shots }) : t('naval.disparar')}
        </button>
      </div>
    </>
  )
}

export function Celular({ view, act, rematch }: GameUiProps) {
  const { busy, error, send } = useAct(act, view.match?.seq)
  const match = view.match
  const priv = match?.private as NavalPrivate | null
  const myTurn = priv?.myTurn ?? false
  useBuzz(myTurn)
  useSonido(myTurn, 'turno')
  if (!match) return null
  const pub = match.public as NavalPublic
  const seats = seatInfo(view)
  const yo = priv?.seat ?? null
  const salva = ultimaSalva(pub, seats)
  const over = pub.phase === 'over'
  return (
    <div className="screen naval-phone">
      {over ? (
        <EstadoFinal testId="naval-estado" texto={estadoTexto(pub, seats, yo)} tono={yo === null ? 'neutral' : pub.winner === yo ? 'gana' : 'pierde'} particulas={pub.winner === yo} />
      ) : (
        <p className={`naval-status${myTurn ? ' naval-myturn' : ''}`} role="status" data-testid="naval-estado">
          {estadoTexto(pub, seats, yo)}
        </p>
      )}
      {salva && pub.phase !== 'placement' && (
        <p className="naval-salva" data-testid="naval-salva">
          {salva}
        </p>
      )}
      {priv && pub.phase === 'placement' && (
        <Colocar priv={priv} listoRival={pub.fleets[other(priv.seat) as 0 | 1]!.ready} nombreRival={seats[other(priv.seat)]?.name ?? ''} busy={busy} send={send} />
      )}
      {priv && pub.phase === 'battle' && <Disparar priv={priv} pub={pub} busy={busy} send={send} />}
      {!priv && <Tableros pub={pub} seats={seats} />}
      {over && pub.revealed && yo !== null && (
        <>
          <Mar etiqueta={t('naval.marRival')} testId="naval-mira" tiros={pub.fleets[other(yo) as 0 | 1]!.incoming} barcos={[...pub.fleets[other(yo) as 0 | 1]!.sunk.map((b) => ({ ...b, clase: 'hundido' as const })), ...pub.revealed[other(yo) as 0 | 1].map((b) => ({ ...b, clase: 'revelado' as const }))]} />
          <RematchBar view={view} rematch={rematch} />
        </>
      )}
      <ActError error={error} />
    </div>
  )
}
