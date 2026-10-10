// Arranque del servidor de Plato Offline.
//   pnpm dev    → con Vite en modo desarrollo y recarga en caliente
//   pnpm start  → sirve la interfaz compilada (apps/web/dist)
// Variables: PORT, RECREO_DB, RECREO_HOST_IP, RECREO_NO_WEB=1, RECREO_QR_TERMINAL=1 (QR en la terminal).
import { join } from 'node:path'
import QRCode from 'qrcode'
import { buildApp } from './app.ts'

const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT ?? 8080)
const dbPath = process.env.RECREO_DB ?? join(import.meta.dirname, '../../../data/recreo.db')

const server = await buildApp({ dbPath, port, dev, web: process.env.RECREO_NO_WEB !== '1' })
const actualPort = await server.listen()

console.log(`Plato Offline escuchando en el puerto ${actualPort}${dev ? ' (desarrollo)' : ''}`)
console.log(`  Anfitrión, en esta máquina: http://localhost:${actualPort}/host`)
console.log(`  Celulares:                  ${server.url}`)
console.log(`  Sala: ${server.service.room.code}`)
// En Windows el script de arranque pide también el QR en la terminal (en la Mac basta /host).
if (process.env.RECREO_QR_TERMINAL === '1') console.log(await QRCode.toString(server.url, { type: 'terminal', small: true }))

let closing = false
const shutdown = async () => {
  if (closing) return
  closing = true
  await server.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
