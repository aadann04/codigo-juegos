// El celular de Batalla naval. Al colocar: tu flota en el tablero (arrastrar un barco lo lleva a otro lado; o tocarlo
// lo escoge, tocar una casilla lo lleva ahí y tocarlo otra vez lo gira), «Al azar» y «Listo». Al disparar: el mar del rival con tus tiros, y tu flota
// solo mientras sostienes «Ver mi flota» (de reojo, los dos celulares se ven igual); `data-barcos-propios` es el espejo
// de cuántos barcos tuyos se están dibujando, para las E2E. Al final, las dos flotas.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { ActError, EstadoFinal, HoldToReveal, RematchBar, useAct, useBuzz, useSonido } from '../../ui/kit.tsx'
import { seatInfo } from '../../ui/players.ts'
import type { GameUiProps } from '../../ui/types.ts'
import type { Casilla } from '../../ui/tablero/Cuadricula.tsx'
import { barcoEn, girarBarco, moverBarco } from '../colocacion.ts'
import { other, SIZE, type Ship } from '../rules.ts'
import type { NavalPrivate, NavalPublic } from '../views.ts'
import { estadoTexto, ultimaSalva } from './Estado.tsx'
import type { Control } from './escena/dibujo.ts'
import { Escena } from './escena/Escena.tsx'
import { Piloto, pilotoActivo } from './escena/piloto.ts'
import { Transicion, Victoria } from './escena/Rotulos.tsx'
import { VUELO } from './escena/tiempos.ts'
import { useSalva } from './escena/useSalva.ts'
import { Mar, type BarcoDibujo } from './Mar.tsx'
import { banderas, Tableros } from './Publica.tsx'

const sinPos = (ships: Ship[]) => ships.map(({ x, y, horizontal }) => ({ x, y, horizontal }))

function Colocar({ priv, listoRival, nombreRival, busy, send, colores }: { priv: NavalPrivate; listoRival: boolean; nombreRival: string; busy: boolean; send: (a: unknown) => Promise<boolean>; colores: [string, string] }) {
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
  // Arrastrar: el barco sigue al dedo desde la casilla donde se agarró. Solo si el dedo cambia de casilla cuenta como
  // arrastre (y el toque no escoge ni gira); si no, es un toque normal.
  const arrastre = useRef<{ i: number; dx: number; dy: number; desde: Casilla; movio: boolean } | null>(null)
  const casillaDe = (e: PointerEvent<HTMLDivElement>): Casilla | null => {
    const m = e.currentTarget.querySelector('svg')?.getScreenCTM()
    if (!m) return null
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: Math.floor(p.x), y: Math.floor(p.y) }
  }
  const agarrar = (e: PointerEvent<HTMLDivElement>) => {
    const c = busy ? null : casillaDe(e)
    const i = c ? barcoEn(ships, c) : -1
    arrastre.current = c && i >= 0 ? { i, dx: c.x - ships[i]!.x, dy: c.y - ships[i]!.y, desde: c, movio: false } : null
  }
  const arrastrar = (e: PointerEvent<HTMLDivElement>) => {
    const a = arrastre.current
    const c = a && casillaDe(e)
    if (!a || !c || (!a.movio && c.x === a.desde.x && c.y === a.desde.y)) return
    if (!a.movio) {
      a.movio = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setElegido(a.i)
      setAviso(null)
    }
    setBorrador((b) => moverBarco(b ?? priv.ships, a.i, { x: c.x - a.dx, y: c.y - a.dy }) ?? b)
  }
  const soltar = () => {
    arrastre.current = null
  }
  const listo = async () => {
    if (borrador && !(await send({ type: 'place', ships: sinPos(borrador) }))) return
    await send({ type: 'ready' })
  }
  const barcos: BarcoDibujo[] = ships.map((b, i) => ({ ...b, i, clase: i === elegido && !priv.ready ? 'elegido' : 'propio' }))
  const color = colores[priv.seat]
  if (priv.ready) {
    return (
      <>
        <Mar etiqueta={t('naval.tuFlota')} testId="naval-flota" barcos={barcos} color={color} />
        <p className="muted center-text">{listoRival ? t('naval.empieza') : t('naval.esperandoA', { nombre: nombreRival })}</p>
      </>
    )
  }
  return (
    <>
      <div className="naval-colocar" onPointerDown={agarrar} onPointerMove={arrastrar} onPointerUp={soltar} onPointerCancel={soltar}>
        <Mar etiqueta={t('naval.tuFlota')} testId="naval-flota" barcos={barcos} tocable={() => !busy} onCasilla={tocar} color={color} />
      </div>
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

function Disparar({ priv, pub, busy, send, colores }: { priv: NavalPrivate; pub: NavalPublic; busy: boolean; send: (a: unknown) => Promise<boolean>; colores: [string, string] }) {
  const [elegidas, setElegidas] = useState<Casilla[]>([])
  const [viendo, setViendo] = useState(false)
  // Al cambiar de turno se limpia la mira.
  useEffect(() => setElegidas([]), [pub.volleys])
  const rival = pub.fleets[other(priv.seat) as 0 | 1]
  const mia = pub.fleets[priv.seat as 0 | 1]
  const hundidos = new Set(mia.sunk.map((b) => b.i))
  const tirado = new Set(rival.incoming.map((s) => s.y * SIZE + s.x))
  const k = (c: Casilla) => c.y * SIZE + c.x
  const tocar = (c: Casilla) =>
    setElegidas((e) => (e.some((x) => k(x) === k(c)) ? e.filter((x) => k(x) !== k(c)) : priv.shots === 1 ? [c] : e.length < priv.shots ? [...e, c] : e))
  const listo = priv.myTurn && elegidas.length === priv.shots
  return (
    <div className="naval-batalla" data-testid="naval-espejo" data-barcos-propios={viendo ? priv.ships.length : 0}>
      <Mar
        etiqueta={t('naval.marRival')}
        testId="naval-mira"
        tiros={rival.incoming}
        salva={pub.volleys}
        barcos={rival.sunk.map((b) => ({ ...b, clase: 'hundido' }))}
        color={colores[other(priv.seat)]}
        elegidas={elegidas}
        tocable={(c) => priv.myTurn && !busy && !tirado.has(k(c))}
        onCasilla={tocar}
      />
      <p className="muted center-text num">{t('naval.aFlote', { n: mia.afloat, total: priv.ships.length })}</p>
      <HoldToReveal compacta testId="naval-ver-flota" aviso={t('naval.verFlota')} onCambio={setViendo}>
        <span className="naval-tu-flota-titulo">{t('naval.tuFlota')}</span>
        <Mar etiqueta={t('naval.tuFlota')} barcos={priv.ships.map((b, i) => ({ ...b, i, clase: hundidos.has(i) ? 'hundido' : 'propio' }))} tiros={mia.incoming} salva={pub.volleys} color={colores[priv.seat]} />
      </HoldToReveal>
      <div className="bottom-bar">
        <button className="btn primary" data-testid="naval-disparar" disabled={!listo || busy} onClick={() => void send({ type: 'fire', shots: elegidas })}>
          {priv.shots > 1 ? t('naval.dispararN', { n: priv.shots }) : t('naval.disparar')}
        </button>
      </div>
    </div>
  )
}

export function Celular({ view, act, rematch }: GameUiProps) {
  const [piloto] = useState(pilotoActivo)
  const { busy, error, send } = useAct(act, view.match?.seq)
  const match = view.match
  const priv = match?.private as NavalPrivate | null
  const myTurn = priv?.myTurn ?? false
  const control = useRef<Control | null>(null)
  useBuzz(myTurn)
  useSonido(myTurn, 'turno')
  useSalva(match?.public as NavalPublic | undefined, control, 'celular', priv?.seat ?? null, piloto)
  if (!match) return null
  const pub = match.public as NavalPublic
  const seats = seatInfo(view)
  const yo = priv?.seat ?? null
  const salva = ultimaSalva(pub, seats)
  const over = pub.phase === 'over'
  const colores = banderas(seats)
  return (
    <Piloto.Provider value={piloto}>
    <div className={`screen naval-phone${piloto ? ' naval-piloto' : ''} fase-${pub.phase}`} style={{ '--n-vuelo': `${VUELO.celular}s` } as CSSProperties}>
      {piloto && <Escena nivel="celular" colores={colores} control={control} ganador={pub.winner as 0 | 1 | null} festejo={pub.winner !== null && pub.winner === yo} />}
      {piloto && <Transicion fase={pub.phase} />}
      {over && piloto ? (
        <Victoria pub={pub} seats={seats} yo={yo} />
      ) : over ? (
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
        <Colocar priv={priv} listoRival={pub.fleets[other(priv.seat) as 0 | 1]!.ready} nombreRival={seats[other(priv.seat)]?.name ?? ''} busy={busy} send={send} colores={colores} />
      )}
      {priv && pub.phase === 'battle' && <Disparar priv={priv} pub={pub} busy={busy} send={send} colores={colores} />}
      {!priv && <Tableros pub={pub} seats={seats} />}
      {over && pub.revealed && yo !== null && (
        <>
          <Mar etiqueta={t('naval.marRival')} testId="naval-mira" color={colores[other(yo)]} tiros={pub.fleets[other(yo) as 0 | 1]!.incoming} barcos={[...pub.fleets[other(yo) as 0 | 1]!.sunk.map((b) => ({ ...b, clase: 'hundido' as const })), ...pub.revealed[other(yo) as 0 | 1].map((b) => ({ ...b, clase: 'revelado' as const }))]} />
          <RematchBar view={view} rematch={rematch} />
        </>
      )}
      <ActError error={error} />
    </div>
    </Piloto.Provider>
  )
}
