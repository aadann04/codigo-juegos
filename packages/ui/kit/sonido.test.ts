import { beforeEach, describe, expect, it } from 'vitest'
import { configurarSonido, estaSilenciado, silenciar, suenaEn, tocar } from './sonido.ts'

const sonados = () => ((globalThis as unknown as { __platoSonidos?: string[] }).__platoSonidos ??= [])

describe('sonidos', () => {
  beforeEach(() => sonados().splice(0))

  it('lo de todos solo en la pantalla principal; lo propio solo en el celular', () => {
    for (const s of ['alarma', 'apagon', 'reunion', 'victoria', 'carta', 'ultima', 'canonazo', 'salpicadura', 'explosion', 'hundido'] as const) {
      expect(suenaEn('principal', s)).toBe(true)
      expect(suenaEn('celular', s)).toBe(false)
    }
    for (const s of ['tareaLista', 'eliminado', 'voto', 'turno'] as const) {
      expect(suenaEn('celular', s)).toBe(true)
      expect(suenaEn('principal', s)).toBe(false)
    }
  })

  it('nada suena antes del primer toque', () => {
    configurarSonido('principal')
    tocar('alarma')
    expect(sonados()).toEqual([])
  })

  it('una pestaña oculta no suena, y el audio se reanuda también si iOS lo dejó «interrupted» (A-34)', () => {
    // Página simulada: ventana con su primer toque, documento visible u oculto y un AudioContext de mentira.
    const g = globalThis as unknown as Record<string, unknown>
    const oyentes: Record<string, () => void> = {}
    const documento = { hidden: false }
    const creados: { state: string; reanudado: number }[] = []
    const nodo = () => ({ gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x: unknown) => x })
    class AudioFalso {
      state = 'running'
      reanudado = 0
      currentTime = 0
      destination = {}
      constructor() {
        creados.push(this)
      }
      resume() {
        this.reanudado++
        return Promise.resolve()
      }
      createGain = nodo
      createOscillator = () => ({ ...nodo(), type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start() {}, stop() {} })
    }
    Object.assign(g, { window: { addEventListener: (t: string, fn: () => void) => (oyentes[t] = fn) }, document: documento, AudioContext: AudioFalso })
    try {
      configurarSonido('principal')
      oyentes.pointerdown!() // primer toque: se crea el contexto
      expect(creados).toHaveLength(1)
      const ctx = creados[0]!
      // Tras reiniciar el servidor, la pestaña vieja de /host sigue conectada en segundo plano: no suena.
      documento.hidden = true
      tocar('alarma')
      expect(sonados()).toEqual([])
      documento.hidden = false
      tocar('alarma')
      expect(sonados()).toEqual(['alarma'])
      // Tras bloquear el iPhone, el contexto queda «interrupted»: se reanuda antes de sonar.
      const antes = ctx.reanudado
      ctx.state = 'interrupted'
      tocar('reunion')
      expect(ctx.reanudado).toBe(antes + 1)
    } finally {
      for (const k of ['window', 'document', 'AudioContext']) delete g[k]
    }
  })

  it('el silencio se puede poner y quitar', () => {
    silenciar(true)
    expect(estaSilenciado()).toBe(true)
    silenciar(false)
    expect(estaSilenciado()).toBe(false)
  })
})
