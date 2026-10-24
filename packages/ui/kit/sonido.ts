// Sonidos cortos y discretos, generados con Web Audio: no hay archivos de audio.
//   Pantalla principal: lo que es de todos (alarma, apagón, reunión, victoria, una carta a la pila, «¡Última!» y,
//   en Batalla naval, el cañonazo, la salpicadura, la explosión y el barco que se hunde).
//   Celular: solo lo propio y bajito (tarea lista, te eliminaron, voto registrado, tu turno).
// Nada suena antes del primer toque o tecla (el navegador lo exige y así nadie se asusta al abrir la página).
// El silencio se recuerda en cada aparato. En el iPhone el audio es «ambient»: con el interruptor de silencio
// puesto, no suena.
import { useSyncExternalStore } from 'react'

export type Sonido = 'alarma' | 'apagon' | 'reunion' | 'victoria' | 'carta' | 'ultima' | 'canonazo' | 'salpicadura' | 'explosion' | 'hundido' | 'tareaLista' | 'eliminado' | 'voto' | 'turno'
export type Lugar = 'principal' | 'celular'

const DE_TODOS: readonly Sonido[] = ['alarma', 'apagon', 'reunion', 'victoria', 'carta', 'ultima', 'canonazo', 'salpicadura', 'explosion', 'hundido']
const PROPIOS: readonly Sonido[] = ['tareaLista', 'eliminado', 'voto', 'turno']
const VOLUMEN: Record<Lugar, number> = { principal: 0.45, celular: 0.12 }
const LLAVE = 'plato.silencio'

/** Qué suena en cada lugar: lo de todos solo en la pantalla principal, lo propio solo en el celular. */
export function suenaEn(lugar: Lugar, s: Sonido): boolean {
  return (lugar === 'principal' ? DE_TODOS : PROPIOS).includes(s)
}

let lugar: Lugar | null = null
let ctx: AudioContext | null = null
let silencio = leerSilencio()
const oyentes = new Set<() => void>()

function leerSilencio(): boolean {
  try {
    return globalThis.localStorage?.getItem(LLAVE) === '1'
  } catch {
    return false
  }
}

/** Registro para las pruebas: los sonidos que sonaron (o que habrían sonado sin bocinas). */
function anotar(s: Sonido): void {
  const w = globalThis as unknown as { __platoSonidos?: string[] }
  ;(w.__platoSonidos ??= []).push(s)
}

/** Crea el contexto de audio con el primer toque o tecla. Antes de eso nada suena. */
function desbloquear(): void {
  if (ctx || typeof AudioContext === 'undefined') return
  try {
    // Safari 17+: «ambient» respeta el interruptor de silencio del iPhone y no corta la música de otras apps.
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'ambient'
    ctx = new AudioContext()
    void ctx.resume()
  } catch {
    ctx = null
  }
}

/** Dice dónde corre la página. Se llama una vez al montar /host o /play. */
export function configurarSonido(donde: Lugar): void {
  lugar = donde
  if (typeof window === 'undefined') return
  window.addEventListener('pointerdown', desbloquear, { once: true, capture: true })
  window.addEventListener('keydown', desbloquear, { once: true, capture: true })
}

export function estaSilenciado(): boolean {
  return silencio
}

export function silenciar(valor: boolean): void {
  silencio = valor
  try {
    globalThis.localStorage?.setItem(LLAVE, valor ? '1' : '0')
  } catch {
    // Sin almacenamiento (modo privado): el silencio dura hasta recargar.
  }
  for (const fn of oyentes) fn()
}

/** Estado del silencio para el botón de la barra. */
export function useSilencio(): [boolean, (v: boolean) => void] {
  const v = useSyncExternalStore(
    (fn) => (oyentes.add(fn), () => oyentes.delete(fn)),
    () => silencio,
    () => false,
  )
  return [v, silenciar]
}

/** Toca un sonido si aplica en este lugar, no está en silencio y ya hubo un primer toque. */
export function tocar(s: Sonido): void {
  if (!lugar || !suenaEn(lugar, s) || silencio || !ctx) return
  // Una pestaña oculta no suena: tras reiniciar el servidor, la pestaña vieja de /host se reconecta sola y
  // repetía cada sonido de la nueva (A-34).
  if (typeof document !== 'undefined' && document.hidden) return
  anotar(s)
  try {
    // Chrome lo deja «suspended»; iOS, «interrupted» después de bloquear el celular o de una llamada.
    if (ctx.state !== 'running') void ctx.resume()
    const salida = ctx.createGain()
    salida.gain.value = VOLUMEN[lugar]
    salida.connect(ctx.destination)
    RECETAS[s](ctx, salida, ctx.currentTime + 0.02)
  } catch {
    // Un sonido que falla no detiene el juego.
  }
}

/** Una nota con envolvente suave (sin chasquidos): sube en 10 ms y se apaga en `dur`. */
function nota(c: AudioContext, out: AudioNode, t: number, freq: number, dur: number, tipo: OscillatorType = 'sine', vol = 1, hasta?: number): void {
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = tipo
  o.frequency.setValueAtTime(freq, t)
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + dur + 0.02)
}

/** Un golpe de ruido filtrado (cañón, agua, explosión): el filtro va de `desde` a `hasta` mientras se apaga. */
function ruido(c: AudioContext, out: AudioNode, t: number, dur: number, desde: number, hasta: number, vol = 1, filtro: BiquadFilterType = 'lowpass'): void {
  const n = Math.ceil(c.sampleRate * dur)
  const buf = c.createBuffer(1, n, c.sampleRate)
  const d = buf.getChannelData(0)
  // Siempre el mismo ruido (es solo el sonido, no las reglas).
  let s = 12345
  for (let i = 0; i < n; i++) d[i] = ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 31 - 1) * (1 - i / n)
  const src = c.createBufferSource()
  src.buffer = buf
  const f = c.createBiquadFilter()
  f.type = filtro
  f.frequency.setValueAtTime(desde, t)
  f.frequency.exponentialRampToValueAtTime(hasta, t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out)
  src.start(t)
  src.stop(t + dur + 0.02)
}

type Receta = (c: AudioContext, out: AudioNode, t: number) => void

const RECETAS: Record<Sonido, Receta> = {
  // Dos tonos que se alternan, tres veces: alarma sin estridencia.
  alarma: (c, o, t) => {
    for (let i = 0; i < 6; i++) nota(c, o, t + i * 0.22, i % 2 ? 660 : 880, 0.2, 'triangle', 0.6)
  },
  // Se apaga: un tono que baja.
  apagon: (c, o, t) => {
    nota(c, o, t, 520, 0.7, 'sine', 0.7, 110)
    nota(c, o, t + 0.05, 260, 0.6, 'triangle', 0.25, 70)
  },
  // Campana de reunión: tres golpes en acorde.
  reunion: (c, o, t) => {
    for (let i = 0; i < 3; i++) {
      nota(c, o, t + i * 0.32, 784, 0.6, 'sine', 0.55)
      nota(c, o, t + i * 0.32, 1175, 0.45, 'sine', 0.2)
    }
  },
  // Victoria: arpegio que sube.
  victoria: (c, o, t) => {
    ;[523, 659, 784, 1047].forEach((f, i) => nota(c, o, t + i * 0.11, f, i === 3 ? 0.7 : 0.25, 'triangle', 0.55))
  },
  // Una carta cae en la pila: un roce corto y grave.
  carta: (c, o, t) => nota(c, o, t, 420, 0.09, 'triangle', 0.5, 260),
  // «¡Última!»: tres notas rápidas que suben.
  ultima: (c, o, t) => {
    ;[740, 880, 1109].forEach((f, i) => nota(c, o, t + i * 0.08, f, 0.16, 'sine', 0.6))
  },
  // Cañonazo: un golpe grave y seco con su trueno.
  canonazo: (c, o, t) => {
    nota(c, o, t, 110, 0.35, 'sine', 0.9, 40)
    ruido(c, o, t, 0.5, 1800, 120, 0.8)
  },
  // Salpicadura: un chapuzón de ruido que se apaga.
  salpicadura: (c, o, t) => {
    ruido(c, o, t, 0.45, 900, 3200, 0.5, 'bandpass')
    ruido(c, o, t + 0.04, 0.35, 5000, 1500, 0.25, 'highpass')
  },
  // Explosión: un estruendo grave, más largo que el cañonazo.
  explosion: (c, o, t) => {
    nota(c, o, t, 90, 0.5, 'sine', 0.9, 30)
    ruido(c, o, t, 0.9, 2400, 80, 1)
  },
  // Barco hundido: un tono que se hunde y unas burbujas.
  hundido: (c, o, t) => {
    nota(c, o, t, 220, 1.1, 'triangle', 0.5, 55)
    for (let i = 0; i < 5; i++) nota(c, o, t + 0.5 + i * 0.13, 500 + i * 90, 0.07, 'sine', 0.3, 900 + i * 120)
  },
  // Tarea lista: dos notas cortas hacia arriba.
  tareaLista: (c, o, t) => {
    nota(c, o, t, 880, 0.14, 'sine', 0.8)
    nota(c, o, t + 0.1, 1320, 0.22, 'sine', 0.8)
  },
  // Te eliminaron: un tono grave que cae.
  eliminado: (c, o, t) => nota(c, o, t, 330, 0.6, 'triangle', 0.8, 90),
  // Voto registrado: un clic suave.
  voto: (c, o, t) => nota(c, o, t, 1200, 0.08, 'sine', 0.7),
  // Tu turno: dos golpes iguales.
  turno: (c, o, t) => {
    nota(c, o, t, 988, 0.12, 'sine', 0.8)
    nota(c, o, t + 0.16, 988, 0.16, 'sine', 0.8)
  },
}
