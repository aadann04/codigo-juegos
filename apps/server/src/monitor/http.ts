// Rutas del monitor: errores de los celulares y de la pantalla principal, «Reportar un problema» y la descarga del reporte.
import { join } from 'node:path'
import { APP_VERSION, monitorErrorBody, monitorReportBody } from '@recreo/engine'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { hashSecret, parseCookies, TOKEN_COOKIE } from '../identity/tokens.ts'
import { isLoopback } from '../net/ip.ts'
import { webDist } from '../web.ts'
import type { RoomService } from '../room/service.ts'
import { HOST_PHONE, HOST_SCREEN } from './monitor.ts'
import { translateStack } from './sourcemaps.ts'

const ASSETS = join(webDist, 'assets')

/** Anfitrión: la propia computadora (dirección del socket) o la clave de anfitrión en la cabecera. Nunca X-Forwarded-For. */
function isHost(req: FastifyRequest, service: RoomService): boolean {
  if (isLoopback(req.socket.remoteAddress)) return true
  const key = req.headers['x-host-key']
  return typeof key === 'string' && service.verifyHostKey(key)
}

/** Quita el token de quien manda de cualquier texto: nunca debe quedar en el reporte. */
function withoutToken(req: FastifyRequest, text: string): string {
  const token = parseCookies(req.headers.cookie)[TOKEN_COOKIE]
  return token ? text.split(token).join('[oculto]') : text
}

/** Alias de quien manda: el jugador por su cookie, o la pantalla del anfitrión. */
function aliasOf(req: FastifyRequest, service: RoomService, pantalla: 'play' | 'host'): string | null {
  if (pantalla === 'host') {
    if (!isHost(req, service)) return null
    return isLoopback(req.socket.remoteAddress) ? HOST_SCREEN : HOST_PHONE
  }
  const token = parseCookies(req.headers.cookie)[TOKEN_COOKIE]
  const device = token ? service.store.deviceByTokenHash(hashSecret(token)) : null
  if (!device) return null
  return service.monitor.aliasFor(device.id, { uaLabel: device.uaLabel, ip: device.lastIp })
}

export function registerMonitorRoutes(app: FastifyInstance, service: RoomService): void {
  const limited = { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }

  // Antes de entrar: versión y si el monitor está encendido, para el aviso de la entrada.
  app.get('/api/info', async () => ({ version: APP_VERSION, monitor: service.monitor.status().enabled }))

  app.post('/api/monitor/error', limited, async (req, reply) => {
    const parsed = monitorErrorBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'error.mensajeInvalido' })
    const b = parsed.data
    // Un celular que todavía no entra también puede fallar: queda como «sin entrar».
    const alias = aliasOf(req, service, b.pantalla) ?? 'sin entrar'
    service.monitor.clientError(alias, b.pantalla === 'host' ? 'pantalla' : 'celular', {
      tipo: b.tipo,
      mensaje: withoutToken(req, b.mensaje),
      ...(b.pila ? { pila: translateStack(withoutToken(req, b.pila), ASSETS) } : {}),
      ...(b.componentes ? { componentes: translateStack(withoutToken(req, b.componentes), ASSETS) } : {}),
      ...(b.juego ? { juego: b.juego } : {}),
      ...(b.fase ? { fase: b.fase } : {}),
      ...(b.ruta ? { ruta: b.ruta } : {}),
    })
    return { ok: true }
  })

  app.post('/api/monitor/report', limited, async (req, reply) => {
    const parsed = monitorReportBody.safeParse(req.body)
    if (!parsed.success) return reply.code(400).send({ error: 'error.mensajeInvalido' })
    const b = parsed.data
    const alias = aliasOf(req, service, b.pantalla)
    if (!alias) return reply.code(401).send({ error: 'error.noAceptado' })
    if (!service.monitor.status().enabled) return reply.code(409).send({ error: 'monitor.apagado' })
    service.monitor.manualReport(alias, { nota: withoutToken(req, b.nota), ...(b.juego ? { juego: b.juego } : {}), ...(b.fase ? { fase: b.fase } : {}) })
    return { ok: true }
  })

  app.get('/api/monitor/latest', async (req, reply) => {
    if (!isHost(req, service)) return reply.code(403).send({ error: 'error.claveAnfitrion' })
    const report = service.monitor.latestReport()
    if (!report) return reply.code(404).send({ error: 'monitor.sinReporte' })
    return reply
      .header('content-type', 'text/markdown; charset=utf-8')
      .header('content-disposition', `attachment; filename="${report.name}"`)
      .send(report.content)
  })
}
