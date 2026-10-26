// Socket.IO: autenticación, validación con Zod de cada mensaje y difusión de vistas.
import { monitorEventLoopDelay } from 'node:perf_hooks'
import { chatEvents, hostChatEvents, hostEvents, playerEvents, type Ack, type ChatServerEvents, type ClientView, type RtFrame } from '@recreo/engine'
import { z } from 'zod'
import type { Server, Socket } from 'socket.io'
import type { ZodType } from 'zod'
import { hashSecret, parseCookies, TOKEN_COOKIE } from '../identity/tokens.ts'
import { isLoopback, normalizeIp } from '../net/ip.ts'
import type { Outcome, RoomService } from './service.ts'

export interface SocketData {
  role: 'player' | 'host'
  deviceId: string | null
  tokenHash: string | null
  ip: string
  /** Canales de chat y época que ya tiene esta pantalla; si cambian, recibe su historial otra vez. */
  chatSync?: string
}

type AppSocket = Socket<Record<string, never>, { view: (v: ClientView) => void; rt: (f: RtFrame) => void; ping: (cb: () => void) => void } & ChatServerEvents, Record<string, never>, SocketData>

/** Entrada de tiempo real: el juego la valida con su propio esquema; aquí solo se acota el tamaño. */
const inputEvent = z.record(z.string().max(16), z.union([z.number(), z.boolean(), z.string().max(32)])).refine((o) => Object.keys(o).length <= 8)

/** Intentos fallidos de clave de anfitrión por IP. */
class KeyAttempts {
  private readonly failures = new Map<string, { count: number; resetAt: number }>()

  blocked(ip: string, now: number): boolean {
    const f = this.failures.get(ip)
    return !!f && f.resetAt > now && f.count >= 5
  }

  fail(ip: string, now: number): void {
    const f = this.failures.get(ip)
    if (!f || f.resetAt <= now) this.failures.set(ip, { count: 1, resetAt: now + 60_000 })
    else f.count++
  }
}

export interface SocketLayer {
  stop(): void
}

export function attachSockets(io: Server, service: RoomService): SocketLayer {
  const attempts = new KeyAttempts()

  io.use((socket, next) => {
    // La dirección sale del socket TCP. X-Forwarded-For y similares se ignoran a propósito.
    const ip = normalizeIp(socket.request.socket.remoteAddress)
    const auth = (socket.handshake.auth ?? {}) as { role?: unknown; hostKey?: unknown }
    const data = socket.data as SocketData
    data.ip = ip
    data.deviceId = null
    data.tokenHash = null
    if (auth.role === 'host') {
      if (!isLoopback(ip)) {
        const now = Date.now()
        if (attempts.blocked(ip, now)) return next(new Error('error.demasiadosIntentos'))
        if (typeof auth.hostKey !== 'string' || !service.verifyHostKey(auth.hostKey)) {
          attempts.fail(ip, now)
          return next(new Error('error.claveAnfitrion'))
        }
      }
      data.role = 'host'
      return next()
    }
    data.role = 'player'
    const token = parseCookies(socket.request.headers.cookie)[TOKEN_COOKIE]
    const device = service.authenticate(token, ip)
    if (device && token) {
      data.deviceId = device.id
      data.tokenHash = hashSecret(token)
    }
    next()
  })

  // Difusión: varios cambios en el mismo ciclo se juntan en una sola ronda de vistas.
  let scheduled = false
  const broadcast = () => {
    if (scheduled) return
    scheduled = true
    setImmediate(() => {
      scheduled = false
      const rev = service.nextRev()
      for (const s of io.sockets.sockets.values()) sendView(s as AppSocket, rev)
    })
  }
  const sendView = (s: AppSocket, rev = service.room.rev) => {
    const v = service.viewFor({ role: s.data.role, deviceId: s.data.deviceId }, rev)
    s.emit('view', v)
    const read = v.chat?.read ?? []
    const key = `${read.join(',')}|${service.chat.epoch}`
    if (s.data.chatSync !== key) {
      s.data.chatSync = key
      s.emit('chat:sync', service.chat.history(read))
    }
  }
  const off = service.onChange(broadcast)

  // Tiempo real: 20 veces por segundo, cada celular con asiento recibe su cuadro (volátil: si se pierde uno, llega el siguiente).
  const offFrame = service.onFrame(() => {
    for (const raw of io.sockets.sockets.values()) {
      const s = raw as AppSocket
      const f = service.frameFor({ role: s.data.role, deviceId: s.data.deviceId })
      if (f) s.volatile.emit('rt', f)
    }
  })

  // Chat: cada mensaje llega solo a quien puede leer su canal en este momento; las reacciones, a todos los que tienen chat.
  const offChat = service.onChat((e) => {
    for (const raw of io.sockets.sockets.values()) {
      const s = raw as AppSocket
      const v = service.chatView({ role: s.data.role, deviceId: s.data.deviceId })
      if (!v || v.mode === 'off') continue
      if (e.type === 'msg' && v.read.includes(e.msg.channel)) s.emit('chat:msg', e.msg)
      if (e.type === 'react') s.emit('chat:react', e.reaction)
    }
  })

  // Una clave nueva o «Borrar todo» dejan sin efecto la clave vieja: salen los anfitriones que entraron con ella
  // desde la red (la propia Mac no usa clave). Después de responder, para que la respuesta les llegue.
  const sacarAnfitrionesDeRed = () =>
    setImmediate(() => {
      for (const raw of io.sockets.sockets.values()) {
        const s = raw as AppSocket
        if (s.data.role === 'host' && !isLoopback(s.data.ip)) s.disconnect(true)
      }
    })

  io.on('connection', (raw) => {
    const socket = raw as AppSocket
    if (socket.data.deviceId) service.connected(socket.data.deviceId)
    sendView(socket)

    const handle = <T>(event: string, schema: ZodType<T>, fn: (payload: T) => Outcome<unknown>) => {
      socket.on(event as never, ((payload: unknown, ack?: unknown) => {
        const reply = typeof ack === 'function' ? (ack as (a: Ack) => void) : () => {}
        const parsed = schema.safeParse(payload ?? {})
        if (!parsed.success) return reply({ ok: false, reason: 'error.mensajeInvalido' })
        try {
          const r = fn(parsed.data)
          reply(r.ok ? { ok: true, data: r.data } : { ok: false, reason: r.reason, data: r.data })
        } catch (err) {
          console.error(`Error en ${event}:`, err)
          const m = service.match
          service.monitor.serverError(err, 'manejador', { evento: event, ...(m ? { juego: m.info.gameId, ...(m.phase() ? { fase: m.phase() } : {}) } : {}) })
          reply({ ok: false, reason: 'error.desconocido' })
        }
      }) as never)
    }

    if (socket.data.role === 'player') {
      const deviceId = () => socket.data.deviceId
      const needDevice = <T>(fn: (id: string, p: T) => Outcome<unknown>) => (p: T): Outcome<unknown> => {
        const id = deviceId()
        return id ? fn(id, p) : { ok: false, reason: 'error.noAceptado' }
      }
      handle('ready', playerEvents.ready, needDevice((id, p) => service.setReady(id, p.ready)))
      handle('retry', playerEvents.retry, needDevice((id) => service.retry(id)))
      handle('action', playerEvents.action, needDevice((id, p) => service.action(id, p.matchId, p.seq, p.action)))
      handle('rematch', playerEvents.rematch, needDevice((id) => service.requestRematch(id)))
      // Joystick a 30 Hz: sin respuesta, para no gastar red; lo que no pasa Zod se ignora.
      socket.on('input' as never, ((payload: unknown) => {
        const id = deviceId()
        const parsed = inputEvent.safeParse(payload)
        if (id && parsed.success) service.input(id, parsed.data)
      }) as never)
      handle('chat:send', chatEvents['chat:send'], needDevice((id, p) => service.sendChat({ role: 'player', deviceId: id }, p.channel, p.text)))
      handle('chat:react', chatEvents['chat:react'], needDevice((id, p) => service.react({ role: 'player', deviceId: id }, p.key)))
      handle('profile:update', playerEvents['profile:update'], needDevice((id, p) => service.updateProfile(id, p.name, p.avatar)))
      handle(
        'claim:decide',
        playerEvents['claim:decide'],
        needDevice((id, p) => {
          const r = service.decideClaim(id, p.deviceId, p.allow)
          if (r.ok) rebindAfterLink(io, p.deviceId, r.data.device?.id ?? null, r.data.device?.tokenHash ?? null, service)
          return r
        }),
      )
    } else {
      handle('host:decide', hostEvents['host:decide'], (p) => service.decide(p.deviceId, p.decision))
      handle('host:link', hostEvents['host:link'], (p) => {
        const r = service.link(p.deviceId, p.same)
        if (r.ok) rebindAfterLink(io, p.deviceId, r.data.device?.id ?? null, r.data.device?.tokenHash ?? null, service)
        return r
      })
      handle('host:kick', hostEvents['host:kick'], (p) => service.kick(p.deviceId, p.block))
      handle('host:mode', hostEvents['host:mode'], (p) => service.setMode(p.mode))
      handle('host:settings', hostEvents['host:settings'], (p) => service.setSettings(p))
      handle('host:address', hostEvents['host:address'], (p) => service.setAddress(p.address))
      handle('host:newKey', hostEvents['host:newKey'], () => {
        const r = service.newHostKey()
        sacarAnfitrionesDeRed()
        return r
      })
      handle('host:startMatch', hostEvents['host:startMatch'], (p) => service.startMatch(p.gameId, p.config, { fillWithBots: p.fillWithBots ?? false }))
      handle('host:rematch', hostEvents['host:rematch'], () => service.hostRematch())
      handle('host:endMatch', hostEvents['host:endMatch'], () => service.endMatch())
      handle('chat:send', chatEvents['chat:send'], (p) => service.sendChat({ role: 'host', deviceId: null }, p.channel, p.text))
      handle('host:chatMode', hostChatEvents['host:chatMode'], (p) => service.setChatMode(p.mode))
      handle('host:chatMute', hostChatEvents['host:chatMute'], (p) => service.muteChat(p.deviceId, p.muted))
      handle('host:chatDelete', hostChatEvents['host:chatDelete'], (p) => service.deleteChat(p.id))
      handle('host:wipe', hostEvents['host:wipe'], () => {
        const r = service.wipe()
        if (r.ok) sacarAnfitrionesDeRed()
        return r
      })
      handle('host:endSession', hostEvents['host:endSession'], () => service.endSession())
      handle('host:cerrar', hostEvents['host:cerrar'], () => service.cerrar(false, isLoopback(socket.data.ip)))
      handle('host:borrarYCerrar', hostEvents['host:borrarYCerrar'], () => service.cerrar(true, isLoopback(socket.data.ip)))
    }

    socket.on('disconnect', (reason) => {
      if (socket.data.deviceId) service.disconnected(socket.data.deviceId, reason)
    })
  })

  // Latencia de cada jugador, cada 5 s.
  const pingTimer = setInterval(() => {
    for (const raw of io.sockets.sockets.values()) {
      const s = raw as AppSocket
      const id = s.data.deviceId
      if (!id) continue
      const sent = performance.now()
      s.timeout(3000).emit('ping', (err?: unknown) => {
        if (!err) service.setLatency(id, performance.now() - sent)
      })
    }
  }, 5000)

  // Retraso del ciclo de eventos (p99), visible en la consola del anfitrión.
  // El histograma incluye la resolución del temporizador: ocioso marca ~10 ms. Se resta para dar el retraso real.
  const resolutionMs = 10
  const loop = monitorEventLoopDelay({ resolution: resolutionMs })
  loop.enable()
  const loopTimer = setInterval(() => {
    const p99 = loop.percentile(99) / 1e6 - resolutionMs
    service.eventLoopDelayMs = Math.max(0, Math.round(p99 * 10) / 10)
    loop.reset()
    service.monitor.perfTick(service.latencies(), service.eventLoopDelayMs, service.onlineCount)
    service.invalidate() // latencias y retraso nuevos en el panel del anfitrión
    for (const s of io.sockets.sockets.values()) {
      if ((s as AppSocket).data.role === 'host') sendView(s as AppSocket)
    }
  }, 5000)

  const sweepTimer = setInterval(() => service.sweep(), 60_000)

  return {
    stop() {
      off()
      offChat()
      offFrame()
      clearInterval(pingTimer)
      clearInterval(loopTimer)
      clearInterval(sweepTimer)
      loop.disable()
    },
  }
}

/**
 * Tras resolver una solicitud: los sockets de la solicitud pasan al dispositivo conocido, y los que todavía
 * usan el token viejo se quedan sin dispositivo (ese token ya no sirve): su siguiente vista llega sin `me`
 * y el celular vuelve a la entrada.
 */
function rebindAfterLink(io: Server, tempId: string, targetId: string | null, newTokenHash: string | null, service: RoomService): void {
  for (const raw of io.sockets.sockets.values()) {
    const s = raw as AppSocket
    if (s.data.deviceId === tempId) {
      service.disconnected(tempId)
      s.data.deviceId = targetId
      s.data.tokenHash = targetId ? newTokenHash : null
      if (targetId) service.connected(targetId)
    } else if (targetId && s.data.deviceId === targetId && s.data.tokenHash !== newTokenHash) {
      service.disconnected(targetId)
      s.data.deviceId = null
      s.data.tokenHash = null
    }
  }
}
