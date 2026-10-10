// Arma el servidor completo. index.ts lo arranca; las pruebas lo arrancan en un puerto libre.
import Fastify from 'fastify'
import QRCode from 'qrcode'
import { Server } from 'socket.io'
import msgpackParser from 'socket.io-msgpack-parser'
import { openDb } from './db/sqlite.ts'
import { Store } from './db/store.ts'
import { registerIdentityRoutes } from './identity/http.ts'
import { isAllowedIp } from './net/ip.ts'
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
}

export async function buildApp(opts: AppOptions) {
  const db = openDb(opts.dbPath)
  const store = new Store(db)
  const lanIp = process.env.RECREO_HOST_IP || localIpv4() || 'localhost'
  const url = `http://${lanIp}:${opts.port}/play`
  const qrSvg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })
  const service = new RoomService(store, {
    url,
    qrSvg,
    ...(opts.now ? { now: opts.now } : {}),
    ...(opts.botDelayMs !== undefined ? { botDelayMs: opts.botDelayMs } : {}),
  })

  // trustProxy apagado: request.ip es siempre la dirección real del socket.
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: false })

  // Solo red local. El modo túnel abre además 100.64.0.0/10.
  app.addHook('onRequest', async (req, reply) => {
    if (!isAllowedIp(req.socket.remoteAddress, service.tunnel)) {
      return reply.code(403).send({ error: 'error.redNoPermitida' })
    }
  })

  await registerIdentityRoutes(app, service)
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
