// A-18: tocar «Usar» con el pulgar todavía en el joystick no debe cancelar la tarea en el siguiente tick.
import { describe, expect, it } from 'vitest'
import type { TiempoReal } from '../../ui/types.ts'
import { MotorCelular } from './motor.ts'

function conectado() {
  const m = new MotorCelular()
  const enviados: { x: number; y: number }[] = []
  const rt: TiempoReal = { onCuadro: () => () => {}, enviar: (j) => enviados.push(j as { x: number; y: number }) }
  m.conectar(rt, 'm1')
  m.activo = true
  return { m, enviados }
}

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe('polizón: el motor del celular', () => {
  it('al tocar «Usar», manda «quieto» en el acto y el joystick no cuenta un momento (A-18)', async () => {
    const { m, enviados } = conectado()
    m.joystick = { x: 1, y: 0 }
    await pausa(80)
    expect(enviados.at(-1)).toMatchObject({ x: 1, y: 0 })
    const antes = enviados.length
    m.detener(200)
    // El «quieto» sale antes que la acción (mismo socket, en orden), sin esperar el siguiente envío.
    expect(enviados.length).toBe(antes + 1)
    expect(enviados.at(-1)).toMatchObject({ x: 0, y: 0 })
    await pausa(120)
    expect(enviados.filter((j) => j.x !== 0).length).toBe(antes)
    // Después de la pausa, el joystick vuelve a contar (si la tarea no empezó, se puede seguir caminando).
    await pausa(200)
    expect(enviados.at(-1)).toMatchObject({ x: 1, y: 0 })
    m.desconectar()
  })
})
