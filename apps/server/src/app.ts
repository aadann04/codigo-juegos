// Arma el servidor completo. index.ts lo arranca; las pruebas lo arrancan en un puerto libre.
import { t } from '@recreo/ui'
import Fastify from 'fastify'
import { Server } from 'socket.io'
import msgpackParser from 'socket.io-msgpack-parser'
import { openDb } from './db/sqlite.ts'
import { Store } from './db/store.ts'
import { registerIdentityRoutes } from './identity/http.ts'
import { networkInterfaces } from 'node:os'
import { isAllowedIp, isLoopback, normalizeIp } from './net/ip.ts'
import { registerMonitorRoutes } from './monitor/http.ts'
import { Monitor } from './monitor/monitor.ts'
import { Direcciones } from './net/direcciones.ts'
import { localAddresses } from './net/localIp.ts'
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
  /** Cierra el proceso desde la consola («Cerrar Plato Offline»); `index.ts` lo pasa, las pruebas casi nunca. */
  salir?: (borrarDatos: boolean) => void
  /** Si «Borrar los datos y cerrar» está disponible (el servidor conoce su carpeta de datos). */
  borrarDatos?: boolean
}

/** Si un nombre de host es esta misma máquina: localhost o una de sus direcciones (o la de RECREO_HOST_IP). */
function esEstaMaquina(hostname: string): boolean {
  const h = hostname.replace(/^\[(.*)\]$/, '$1').toLowerCase()
  if (h === 'localhost' || isLoopback(h) || h === process.env.RECREO_HOST_IP) return true
  return Object.values(networkInterfaces()).some((lista) => lista?.some((i) => normalizeIp(i.address) === normalizeIp(h)))
}

/** Si un `Origin` es una página de este mismo servidor: esta máquina y el mismo puerto (A-38). */
function origenPropio(origin: string, puerto: number): boolean {
  try {
    const u = new URL(origin)
    return u.protocol === 'http:' && Number(u.port || 80) === puerto && esEstaMaquina(u.hostname)
  } catch {
    return false
  }
}

/** La página que ve un celular que entra desde una red que no es la local (A-27). */
const paginaRedNoPermitida = `<!doctype html>
<html lang="es-MX">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Plato Offline</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0e1022;color:#f4f1ea;font-family:system-ui,sans-serif">
<main style="max-width:28rem;padding:24px;text-align:center"><h1 style="font-size:1.5rem">${t('error.redNoPermitida')}</h1><p style="line-height:1.5">${t('error.redNoPermitidaDetalle')}</p></main>
</body>
</html>`

export async function buildApp(opts: AppOptions) {
  const db = openDb(opts.dbPath)
  if (opts.timeScale && opts.timeScale !== 1 && !opts.now) {
    const origin = opts.timeOrigin ?? Date.now()
    const scale = opts.timeScale
    opts = { ...opts, now: () => origin + (Date.now() - origin) * scale }
  }
  const store = new Store(db)
  const direcciones = new Direcciones({ port: opts.port, list: localAddresses, forced: process.env.RECREO_HOST_IP || undefined })
  await direcciones.refresh()
  // El monitor nace antes que la sala; los nombres a borrar los pide a la sala cuando ya existe.
  let names: () => string[] = () => store.profileNames()
  const monitor = new Monitor({
    dir: opts.reportsDir ?? null,
    enabled: store.latestRoom()?.monitor ?? true,
    ...(opts.now ? { now: opts.now } : {}),
    names: () => names(),
    lanIp: direcciones.chosen,
  })
  const service = new RoomService(store, {
    direcciones,
    monitor,
    ...(opts.timeScale ? { timeScale: opts.timeScale } : {}),
    ...(opts.now ? { now: opts.now } : {}),
    ...(opts.botDelayMs !== undefined ? { botDelayMs: opts.botDelayMs } : {}),
    ...(opts.salir ? { salir: opts.salir, borrarDatos: opts.borrarDatos ?? false } : {}),
  })
  names = () => service.knownNames()

  // trustProxy apagado: request.ip es siempre la dirección real del socket.
  const app = Fastify({ logger: opts.logger ?? false, trustProxy: false })
  const puerto = () => {
    const a = app.server.address()
    return typeof a === 'object' && a ? a.port : opts.port
  }

  // Solo red local. El modo túnel abre además 100.64.0.0/10. A una página se le responde con una página en español
  // (antes el celular veía el texto `{"error":…}`, A-27); a la API y a Socket.IO, con su código.
  app.addHook('onRequest', async (req, reply) => {
    if (!isAllowedIp(req.socket.remoteAddress, service.tunnel)) {
      if (req.url.startsWith('/api/') || req.url.startsWith('/socket.io')) return reply.code(403).send({ error: 'error.redNoPermitida' })
      return reply.code(403).type('text/html; charset=utf-8').send(paginaRedNoPermitida)
    }
    // Contra DNS rebinding: solo se atiende a quien llama a esta máquina por su nombre (localhost) o una de sus
    // direcciones, no a una página de otro sitio que apunte a 127.0.0.1 (A-38).
    const host = req.headers.host
    if (host && !esEstaMaquina(URL.canParse(`http://${host}`) ? new URL(`http://${host}`).hostname : '')) return reply.code(403).send({ error: 'error.redNoPermitida' })
  })

  await registerIdentityRoutes(app, service)
  registerMonitorRoutes(app, service)
  const closeWeb = opts.web === false ? async () => {} : await registerWeb(app, opts.dev ?? false)

  const io = new Server(app.server, {
    parser: msgpackParser,
    serveClient: false,
    // En desarrollo, Socket.IO no cierra los WebSocket ajenos: uno es el de recarga en caliente de Vite. Fuera de
    // desarrollo sí, o uno a otra ruta se quedaba abierto e impedía cerrar con Control + C (A-55).
    destroyUpgrade: !opts.dev,
    // Sin recuperación de sesión: cada reconexión pasa otra vez por la cookie (y la clave de anfitrión) y recibe la
    // vista completa y el historial del chat. Con ella, un celular cuyo asiento ya se pasó a otro volvía como el jugador.
    // Solo desde la red local y, si es un navegador (trae `Origin`), solo una página de este mismo servidor: si no,
    // cualquier página abierta en la Mac podía conectarse como anfitrión (A-38). Sin `Origin` no es un navegador.
    allowRequest: (req, cb) => {
      const origin = req.headers.origin
      cb(null, isAllowedIp(req.socket.remoteAddress, service.tunnel) && (!origin || origenPropio(origin, puerto())))
    },
  })
  const sockets = attachSockets(io, service)

  return {
    app,
    io,
    service,
    monitor,
    get url() {
      return direcciones.url
    },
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
