// Arma el servidor completo. index.ts lo arranca; las pruebas lo arrancan en un puerto libre.
import Fastify from 'fastify'
import QRCode from 'qrcode'
import { Server } from 'socket.io'
import msgpackParser from 'socket.io-msgpack-parser'
import { openDb } from './db/sqlite.ts'
import { Store } from './db/store.ts'
import { registerIdentityRoutes } from './identity/http.ts'
import { isAllowedIp } from './net/ip.ts'
import { registerMonitorRoutes } from './monitor/http.ts'
import { Monitor } from './monitor/monitor.ts'
import { localIpv4 } from './net/localIp.ts'
import { RoomService } from './room/service.ts'
import { attachSockets } from './room/socket.ts'
import { registerWeb } from './web.ts'

export interface AppOptions {
  dbPath: string
  port: number
  host?: string
  dev?: boolean
  web?: boolean
  now?: () => number
  logger?: boolean
  botDelayMs?: number
  /** Carpeta del monitor de pruebas. Sin carpeta, el monitor no escribe nada. */
  reportsDir?: string
  /** Reloj acelerado para el simulador: `now` corre esta cantidad de veces más rápido. */
  timeScale?: number
  /** Origen del reloj acelerado; el simulador lo fija para que el reloj siga igual tras un reinicio. */
  timeOrigin?: number
}

export async function buildApp(opts: AppOptions) {
  const db = openDb(opts.dbPath)
  if (opts.timeScale && opts.timeScale !== 1 && !opts.now) {
    const origin = opts.timeOrigin ?? Date.now()
    const scale = opts.timeScale
    opts = { ...opts, now: () => origin + (Date.now() - origin) * scale }
  }
  const store = new Store(db)
  const detectedIp = process.env.RECREO_HOST_IP || localIpv4()
  const lanIp = detectedIp || 'localhost'
  const url = `http://${lanIp}:${opts.port}/play`
  const qrSvg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
  // El monitor nace antes que la sala; los nombres a borrar los pide a la sala cuando ya existe.
  let names: () => string[] = () => store.profileNames()
  const monitor = new Monitor({
    dir: opts.reportsDir ?? null,
    enabled: store.latestRoom()?.monitor ?? true,
    ...(opts.now ? { now: opts.now } : {}),
    names: () => names(),
    lanIp: detectedIp,
  })
  const service = new RoomService(store, {
    url,
    qrSvg,
    monitor,
    ...(opts.timeScale ? { timeScale: opts.timeScale } : {}),
    ...(opts.now ? { now: opts.now } : {}),
    ...(opts.botDelayMs !== undefined ? { botDelayMs: opts.botDelayMs } : {}),
  })
  names = () => service.knownNames()

  // trustProxy apagado: request.ip es siempre la dirección real del socket.
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: false })

  // Solo red local. El modo túnel abre además 100.64.0.0/10.
  app.addHook('onRequest', async (req, reply) => {
    if (!isAllowedIp(req.socket.remoteAddress, service.tunnel)) {
      return reply.code(403).send({ error: 'error.redNoPermitida' })
    }
  })

  await registerIdentityRoutes(app, service)
  registerMonitorRoutes(app, service)
  const closeWeb = opts.web === false ? async () => {} : await registerWeb(app, opts.dev ?? false)

  const io = new Server(app.server, {
    parser: msgpackParser,
    serveClient: false,
    // Sin esto, Socket.IO cierra al segundo cualquier WebSocket ajeno, como el de recarga en caliente de Vite.
    destroyUpgrade: false,
    connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000, skipMiddlewares: true },
    allowRequest: (req, cb) => cb(null, isAllowedIp(req.socket.remoteAddress, service.tunnel)),
  })
  const sockets = attachSockets(io, service)

  return {
    app,
    io,
    service,
    monitor,
    url,
    async listen() {
      await app.listen({ port: opts.port, host: opts.host ?? '0.0.0.0' })
      const address = app.server.address()
      return typeof address === 'object' && address ? address.port : opts.port
    },
    async close() {
      sockets.stop()
      service.stop()
      io.close()
      await closeWeb()
      await app.close()
      db.close()
    },
  }
}
