// Monitor de pruebas, lado del cliente: manda al servidor los errores de esta pantalla y los reportes manuales.
// Con límite: a lo más 10 errores por minuto y sin repetir el mismo en 60 s, para no saturar la red.
import type { MonitorErrorBody } from '@recreo/engine'
import { useRoom } from './room.ts'
import { HOST_KEY, load } from './storage.ts'

const MAX_PER_MINUTE = 10
const REPEAT_MS = 60_000
let windowStart = 0
let sentInWindow = 0
const lastSent = new Map<string, number>()

const pantalla = (): 'play' | 'host' => (location.pathname.startsWith('/host') ? 'host' : 'play')

/** Juego y fase de la partida que se ve en esta pantalla. */
export function gameContext(): { juego?: string; fase?: string } {
  const m = useRoom.getState().view?.match
  if (!m) return {}
  const phase = (m.public as { phase?: unknown } | null)?.phase
  return { juego: m.gameId, ...(typeof phase === 'string' ? { fase: phase } : {}) }
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { 'content-type': 'application/json' }
  const key = pantalla() === 'host' ? load(HOST_KEY, true) : null
  if (key) h['x-host-key'] = key
  return h
}

export function reportError(tipo: MonitorErrorBody['tipo'], err: unknown, componentes?: string): void {
  const e = err instanceof Error ? err : new Error(typeof err === 'string' ? err : JSON.stringify(err) ?? String(err))
  const mensaje = `${e.name && e.name !== 'Error' ? `${e.name}: ` : ''}${e.message}`.slice(0, 500)
  const now = Date.now()
  if ((lastSent.get(mensaje) ?? -Infinity) > now - REPEAT_MS) return
  if (now - windowStart > 60_000) {
    windowStart = now
    sentInWindow = 0
  }
  if (++sentInWindow > MAX_PER_MINUTE) return
  lastSent.set(mensaje, now)
  const body: MonitorErrorBody = {
    pantalla: pantalla(),
    tipo,
    mensaje,
    ...(e.stack ? { pila: e.stack.slice(0, 8000) } : {}),
    ...(componentes ? { componentes: componentes.slice(0, 4000) } : {}),
    ...gameContext(),
    ruta: location.pathname.slice(0, 100),
  }
  void fetch('/api/monitor/error', { method: 'POST', headers: headers(), body: JSON.stringify(body), keepalive: true }).catch(() => {})
}

/** «Reportar un problema»: la nota con el juego y la fase actuales. */
export async function reportProblem(nota: string): Promise<boolean> {
  try {
    const res = await fetch('/api/monitor/report', { method: 'POST', headers: headers(), body: JSON.stringify({ pantalla: pantalla(), nota, ...gameContext() }) })
    return res.ok
  } catch {
    return false
  }
}

let installed = false
export function installMonitor(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  window.addEventListener('error', (e) => reportError('excepcion', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => reportError('promesa', e.reason))
}

/** Versión y si el monitor está encendido; lo pide la entrada antes de tener conexión. */
export async function serverInfo(): Promise<{ version: string; monitor: boolean } | null> {
  try {
    const res = await fetch('/api/info')
    return res.ok ? ((await res.json()) as { version: string; monitor: boolean }) : null
  } catch {
    return null
  }
}
