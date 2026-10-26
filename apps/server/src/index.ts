// Arranque del servidor de Plato Offline.
//   pnpm dev    → con Vite en modo desarrollo y recarga en caliente
//   pnpm start  → sirve la interfaz compilada (apps/web/dist)
// Variables: PORT, RECREO_DB, RECREO_HOST_IP, RECREO_NO_WEB=1, RECREO_QR_TERMINAL=1 (QR en la terminal),
//            RECREO_REPORTES (carpeta del monitor de pruebas; por omisión reportes/ en la raíz del repo),
//            RECREO_DATOS (carpeta de datos aparte: la base y los reportes van ahí y la consola puede borrarla),
//            RECREO_WEB (la interfaz compilada, si no está en apps/web/dist; la usa el paquete para Mac).
import { rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import QRCode from 'qrcode'
import { buildApp } from './app.ts'
import { carpetaBorrable, rutas } from './datos.ts'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT ?? 8080)
const { db: dbPath, reportes: reportsDir, datos } = rutas(process.env, join(import.meta.dirname, '../../..'))
const borrable = carpetaBorrable(datos, dbPath)

// RECREO_TIME_SCALE (solo simulador): el reloj de los juegos corre más rápido. RECREO_BOT_DELAY_MS: pausa de los bots.
const timeScale = Number(process.env.RECREO_TIME_SCALE ?? 1) || 1
const timeOrigin = process.env.RECREO_TIME_ORIGIN ? Number(process.env.RECREO_TIME_ORIGIN) : undefined
const botDelayMs = process.env.RECREO_BOT_DELAY_MS ? Number(process.env.RECREO_BOT_DELAY_MS) : undefined
// Con el puerto ocupado (casi siempre: Plato Offline ya está abierto en otra ventana), se avisa y se sale antes de
// abrir la base y el reporte de la sesión; si no, el proceso se quedaba colgado y ensuciaba el reporte (A-23).
const ocupado = await new Promise<string | null>((resolve) => {
  const prueba = createServer()
  prueba.once('error', (err: NodeJS.ErrnoException) => resolve(err.code ?? 'error'))
  prueba.once('listening', () => prueba.close(() => resolve(null)))
  prueba.listen(port, '0.0.0.0')
})
if (ocupado) {
  console.error(
    ocupado === 'EADDRINUSE'
      ? `El puerto ${port} ya está ocupado: ¿Plato Offline ya está abierto en otra ventana? Usa esa ventana, o ciérrala (Control + C) y vuelve a intentar.`
      : `No pude usar el puerto ${port} (${ocupado}).`,
  )
  process.exit(1)
}

// «Cerrar Plato Offline» y «Borrar los datos y cerrar», desde la consola de la propia computadora.
const salir = (borrarDatos: boolean) => void shutdown('cierre', borrarDatos)()
const server = await buildApp({ dbPath, port, dev, web: process.env.RECREO_NO_WEB !== '1', reportsDir, timeScale, salir, borrarDatos: borrable, ...(timeOrigin ? { timeOrigin } : {}), ...(botDelayMs !== undefined ? { botDelayMs } : {}) })

// Errores que nadie atrapó: quedan en el monitor y el servidor sigue atendiendo a los demás. Si el monitor también
// fallara, se ignora: aquí nada puede lanzar, o Node termina (A-29).
process.on('uncaughtException', (err) => {
  try {
    console.error('Error sin atrapar:', err)
    server.monitor.serverError(err, 'excepcion')
  } catch {}
})
process.on('unhandledRejection', (reason) => {
  try {
    console.error('Promesa sin atrapar:', reason)
    server.monitor.serverError(reason, 'promesa')
  } catch {}
})
const actualPort = await server.listen()

console.log(`Plato Offline escuchando en el puerto ${actualPort}${dev ? ' (desarrollo)' : ''}`)
console.log(`  Anfitrión, en esta máquina: http://localhost:${actualPort}/host`)
console.log(`  Celulares:                  ${server.url}`)
console.log(`  Sala: ${server.service.room.code}`)
// En Windows el script de arranque pide también el QR en la terminal (en la Mac basta /host).
if (process.env.RECREO_QR_TERMINAL === '1') console.log(await QRCode.toString(server.url, { type: 'terminal', small: true }))

let closing = false
function shutdown(motivo: 'ctrlc' | 'cierre', borrarDatos = false) {
  return async () => {
    if (closing) return
    closing = true
    const report = server.monitor.close(motivo)
    if (report && !borrarDatos) console.log(`Reporte de la sesión: ${report}`)
    // Si algún socket no deja cerrar (A-55), se sale a los 3 s de todos modos: el reporte ya quedó escrito.
    const terminar = () => {
      if (borrarDatos && datos && borrable) {
        rmSync(datos, { recursive: true, force: true })
        console.log(`Datos borrados: ${datos}`)
      }
      process.exit(0)
    }
    setTimeout(terminar, 3000).unref()
    await server.close().catch(() => {})
    terminar()
  }
}
process.on('SIGINT', shutdown('ctrlc'))
process.on('SIGTERM', shutdown('cierre'))
// En Windows, cerrar la ventana de la terminal manda SIGHUP.
process.on('SIGHUP', shutdown('cierre'))
