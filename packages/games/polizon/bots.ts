// Bot de Polizón en tiempo real. Decide solo con lo que ve su asiento (vista privada, vista pública y su
// cuadro de visión), así que la misma función juega en el servidor y en el simulador. Camina con búsqueda de
// caminos sobre la cuadrícula. Tripulante: va a sus tareas, reporta cuerpos, arregla luces y corre a la alarma.
// Polizón: finge tareas, persigue a quien ve a solas cuando puede eliminar, elimina sin testigos y sabotea a veces.
// Si cubre a una persona desconectada, sea cual sea su rol, se queda quieto y solo salta el voto (A-26).
import type { Ctx, Rng, Seat } from '@recreo/engine'
import { camino, distancia, type Joystick, type Punto } from '@recreo/realtime'
import { isCovered, type PolizonPublic } from '../polizon-cuartos/nucleo.ts'
import { ROOMS } from '../polizon-cuartos/rules.ts'
import { ALTO, ANCHO, BOTON_EMERGENCIA, DUCTOS, PANEL_LUCES, PANELES_ALARMA, solido } from './mapa.ts'
import { ALCANCE_DUCTO, ALCANCE_ELIMINAR, ALCANCE_USAR, type PolizonRtAction, type PolizonRtState } from './rules.ts'
import { cuadro, privateView, publicView, type Cuadro, type PolizonRtPrivate } from './views.ts'

export interface Decision {
  joystick: Joystick
  accion: PolizonRtAction | null
}

const QUIETO: Joystick = { x: 0, y: 0, n: 0 }

/** Dirección del joystick para ir de `p` a `meta` por el camino más corto. Quieto si ya llegó. */
export function rumbo(p: Punto, meta: Punto, cerrado: string | null, fantasma: boolean, llegada = 0.6): Joystick {
  if (distancia(p, meta) <= llegada) return QUIETO
  const muros = solido((cerrado as never) ?? null, fantasma)
  const ruta = camino(p, meta, muros, ANCHO, ALTO)
  // Siguiente punto del camino que todavía no alcanza; si no hay camino, directo.
  const sig = ruta?.find((q) => distancia(p, q) > 0.35) ?? meta
  const dx = sig.x - p.x
  const dy = sig.y - p.y
  const d = Math.hypot(dx, dy) || 1
  return { x: dx / d, y: dy / d, n: 0 }
}

export function decidir(priv: PolizonRtPrivate, pub: PolizonPublic, c: Cuadro, now: number, rng: Rng): Decision {
  const nada: Decision = { joystick: QUIETO, accion: null }
  if (pub.phase === 'voting') return { joystick: QUIETO, accion: priv.alive && priv.myVote === null ? { type: 'vote', target: 'skip' } : null }
  if (pub.phase !== 'play') return nada
  const yo = c.yo
  const cerrado = pub.sabotage?.kind === 'puertas' ? pub.sabotage.room : null
  const ir = (meta: Punto, llegada?: number) => rumbo(yo, meta, cerrado, !priv.alive, llegada)

  // En plena tarea: quieto hasta que termine.
  if (priv.active) return { joystick: QUIETO, accion: now >= priv.active.readyAt ? { type: 'finishTask' } : null }

  if (priv.alive && priv.role === 'tripulante') {
    if (c.cuerpos.length) return { joystick: QUIETO, accion: { type: 'report' } }
    if (pub.sabotage?.kind === 'luces') {
      return distancia(yo, PANEL_LUCES) <= ALCANCE_USAR - 0.2 ? { joystick: QUIETO, accion: { type: 'fixLights' } } : { joystick: ir(PANEL_LUCES, 0.4), accion: null }
    }
    if (pub.sabotage?.kind === 'alarma') {
      // Cada quien va al panel más cercano; así se reparten entre los dos.
      const panel = distancia(yo, PANELES_ALARMA[0]) <= distancia(yo, PANELES_ALARMA[1]) ? PANELES_ALARMA[0] : PANELES_ALARMA[1]
      return { joystick: ir(panel, 0.5), accion: null }
    }
  }

  if (priv.alive && priv.role === 'polizon') {
    const listo = priv.killReadyAt !== null && now >= priv.killReadyAt
    const presas = c.otros.filter((o) => !o.fantasma && !priv.partners.includes(o.seat))
    const presa = presas.sort((a, b) => distancia(yo, a) - distancia(yo, b))[0]
    // Solo cuando su presa es la única persona a la vista: sin testigos.
    if (listo && presa && presas.length === 1) {
      if (distancia(yo, presa) <= ALCANCE_ELIMINAR - 0.1) return { joystick: QUIETO, accion: { type: 'kill', target: presa.seat } }
      return { joystick: ir(presa, 0.3), accion: null }
    }
    if (priv.sabotageReadyAt !== null && now >= priv.sabotageReadyAt && !pub.sabotage && rng.next() < 0.004) {
      const kind = rng.pick(['luces', 'alarma', 'puertas'] as const)
      return { joystick: QUIETO, accion: kind === 'puertas' ? { type: 'sabotage', kind, room: rng.pick(ROOMS) } : { type: 'sabotage', kind } }
    }
    // A veces usa un ducto que tiene a la mano.
    if (rng.next() < 0.002 && DUCTOS.some((d) => distancia(yo, d.pa) <= ALCANCE_DUCTO || distancia(yo, d.pb) <= ALCANCE_DUCTO)) return { joystick: QUIETO, accion: { type: 'vent' } }
  }

  // Tareas (el polizón las finge; los fantasmas de la tripulación también las hacen).
  const pendientes = priv.tasks.filter((t) => !t.done)
  if (pendientes.length && (priv.role === 'tripulante' || priv.alive)) {
    // El polizón cambia de tarea fingida cada 15 s para no quedarse en un lugar.
    const t = priv.role === 'polizon' ? pendientes[(Math.floor(now / 15_000) + priv.seat) % pendientes.length]! : pendientes.sort((a, b) => distancia(yo, a) - distancia(yo, b))[0]!
    if (distancia(yo, t) <= ALCANCE_USAR - 0.3) {
      return priv.role === 'tripulante' ? { joystick: QUIETO, accion: { type: 'startTask', spot: t.spot } } : nada
    }
    return { joystick: ir(t, 0.4), accion: null }
  }
  // Sin nada que hacer: espera junto al botón de emergencia.
  return { joystick: ir(BOTON_EMERGENCIA, 2), accion: null }
}

/** Decisión del bot de un asiento con el estado completo, viendo solo lo que ese asiento ve. */
export function decidirEn(s: PolizonRtState, seat: Seat, ctx: Ctx): Decision {
  if (isCovered(s, seat)) {
    const salta = s.phase === 'voting' && s.players[seat]!.alive && s.votes[seat] === null
    return { joystick: QUIETO, accion: salta ? { type: 'vote', target: 'skip' } : null }
  }
  return decidir(privateView(s, seat), publicView(s), cuadro(s, seat), ctx.now, ctx.rng)
}

export const bot = (s: PolizonRtState, seat: Seat, ctx: Ctx): PolizonRtAction | null => decidirEn(s, seat, ctx).accion
export const botInput = (s: PolizonRtState, seat: Seat, ctx: Ctx): Joystick => decidirEn(s, seat, ctx).joystick

export type { Rng }
