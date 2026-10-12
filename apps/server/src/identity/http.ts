// Rutas de entrada: crear dispositivo, pedir que la Mac lo reconozca y consultar quién soy.
import rateLimit from '@fastify/rate-limit'
import { claimBody, joinBody, relinkBody } from '@recreo/engine'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { isLoopback, normalizeIp } from '../net/ip.ts'
import type { RoomService } from '../room/service.ts'
import { parseCookies, TOKEN_COOKIE } from './tokens.ts'
import { describeUserAgent } from './userAgent.ts'

// 400 días: el máximo que aceptan los navegadores.
const COOKIE_MAX_AGE = 400 * 24 * 60 * 60

function setTokenCookie(reply: FastifyReply, token: string): void {
  reply.header('set-cookie', `${TOKEN_COOKIE}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${COOKIE_MAX_AGE}`)
}

function clearTokenCookie(reply: FastifyReply): void {
  reply.header('set-cookie', `${TOKEN_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`)
}

function clientIp(req: FastifyRequest): string {
  return normalizeIp(req.socket.remoteAddress)
}

function tokenOf(req: FastifyRequest): string | undefined {
  return parseCookies(req.headers.cookie)[TOKEN_COOKIE]
}

function meBody(d: { id: string; publicId: string; status: string; name: string }) {
  return { deviceId: d.id, publicId: d.publicId, status: d.status, name: d.name }
}

export async function registerIdentityRoutes(app: FastifyInstance, service: RoomService): Promise<void> {
  await app.register(rateLimit, {
    global: false,
    // Siempre la dirección del socket: nunca cabeceras que el cliente puede inventar.
    keyGenerator: (req) => clientIp(req),
    // La propia Mac ya es anfitrión; el límite es para que nadie llene la sala desde la red.
    allowList: (req) => isLoopback(req.socket.remoteAddress),
    errorResponseBuilder: () => ({ statusCode: 429, error: 'error.demasiadosIntentos' }),
  })
  const limited = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } }

  app.get('/api/me', async (req, reply) => {
    const device = service.authenticate(tokenOf(req), clientIp(req))
    if (!device) return reply.code(401).send({ error: 'error.noEncontrado' })
    return meBody(device)
  })

  /** Animal y color libres para la entrada, y los colores que ya tiene alguien. */
  app.get('/api/sugerencia', async () => service.sugerencia())

  app.post('/api/join', limited, async (req, reply) => {
    const existing = service.authenticate(tokenOf(req), clientIp(req))
    if (existing) return meBody(existing)
    const parsed = joinBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'error.mensajeInvalido' })
    const r = service.join(parsed.data, clientIp(req), describeUserAgent(req.headers['user-agent']))
    if (!r.ok) return reply.code(409).send({ error: r.reason, ...(r.data as object) })
    setTokenCookie(reply, r.data.token)
    return meBody(r.data.device)
  })

  app.post('/api/relink', limited, async (req, reply) => {
    const existing = service.authenticate(tokenOf(req), clientIp(req))
    if (existing) return meBody(existing)
    const parsed = relinkBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'error.mensajeInvalido' })
    const r = service.requestRelink(parsed.data.publicId, clientIp(req), describeUserAgent(req.headers['user-agent']))
    if (!r.ok) return reply.code(404).send({ error: r.reason })
    setTokenCookie(reply, r.data.token)
    return { ...meBody(r.data.device), claimsName: r.data.targetName }
  })

  // Pasar asiento: este celular pide seguir como otro jugador. Queda pendiente hasta que lo autoricen.
  app.post('/api/claim', limited, async (req, reply) => {
    const existing = service.authenticate(tokenOf(req), clientIp(req))
    if (existing) return reply.code(409).send({ error: 'error.yaRegistrado' })
    const parsed = claimBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'error.mensajeInvalido' })
    const r = service.requestTransfer(parsed.data.name, clientIp(req), describeUserAgent(req.headers['user-agent']))
    if (!r.ok) return reply.code(404).send({ error: r.reason })
    setTokenCookie(reply, r.data.token)
    return { ...meBody(r.data.device), claimsName: r.data.targetName }
  })

  // Borrar mis datos: necesita HTTP para poder apagar la cookie HttpOnly.
  app.post('/api/forget', async (req, reply) => {
    const device = service.authenticate(tokenOf(req), clientIp(req))
    if (!device) return reply.code(401).send({ error: 'error.noEncontrado' })
    const r = service.forget(device.id)
    if (!r.ok) return reply.code(409).send({ error: r.reason })
    clearTokenCookie(reply)
    return { ok: true }
  })
}
