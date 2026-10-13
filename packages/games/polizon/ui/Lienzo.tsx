// El lienzo de la partida: dibuja con Canvas 2D a la tasa de cuadros que sostenga el celular (tope de 120),
// con la cámara sobre tu avatar. Pausa el dibujo con la pestaña oculta.
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import { Ritmo } from '@recreo/realtime'
import { useEffect, useRef } from 'react'
import type { Room } from '../../polizon-cuartos/rules.ts'
import { roomName } from '../../polizon-cuartos/ui/Comun.tsx'
import type { SeatInfo } from '../../ui/players.ts'
import { solido } from '../mapa.ts'
import type { PolizonPublic, PolizonRtPrivate } from '../views.ts'
import { dibujar, type Figura } from './dibujo.ts'
import { radioDibujo } from './vision.ts'
import type { MotorCelular } from './motor.ts'

const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

interface Props {
  motor: MotorCelular
  priv: PolizonRtPrivate
  pub: PolizonPublic
  seats: SeatInfo[]
  aqui: Room | null
}

export function Lienzo(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  // Lo más nuevo de las props, para el bucle de dibujo (que no se vuelve a crear en cada render).
  const datos = useRef(props)
  datos.current = props

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d', { alpha: false })!
    const ritmo = new Ritmo()
    // Con la batería baja (Android), tope de 60.
    void (navigator as Navigator & { getBattery?: () => Promise<{ level: number; charging: boolean }> })
      .getBattery?.()
      .then((b) => (ritmo.bateriaBaja = b.level < 0.2 && !b.charging))
      .catch(() => {})
    let w = 0
    let h = 0
    let dpr = 1
    const medir = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(2, window.devicePixelRatio || 1)
      w = r.width
      h = r.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(canvas)
    let id = 0
    let antes = performance.now()
    let marcado = 0
    const figura = (seat: number, x: number, y: number, extra: Partial<Figura> = {}): Figura => {
      const s = datos.current.seats[seat]
      return {
        seat,
        x,
        y,
        color: s?.color ? (playerColors[s.color] ?? '#ffffff') : '#ffffff',
        emoji: s?.avatar ? (avatarEmoji[s.avatar] ?? '🙂') : '🤖',
        nombre: s?.name ?? '',
        ...extra,
      }
    }
    const cuadro = (ahora: number) => {
      id = requestAnimationFrame(cuadro)
      if (document.hidden || !w || !h) return
      const dt = ahora - antes
      antes = ahora
      const { motor, priv, pub } = datos.current
      motor.paso(dt)
      if (!ritmo.toca(ahora) || !motor.yo || !motor.ultimo) return
      const t0 = performance.now()
      const hora = motor.horaServidor()
      const cerrado = pub.sabotage?.kind === 'puertas' ? pub.sabotage.room : null
      const otros = [...motor.otros.muestra(hora).values()].map((o) => figura(o.seat, o.x, o.y, { fantasma: o.fantasma }))
      const cuerpos = [...motor.cuerpos.muestra(hora).values()].map((o) => figura(o.seat, o.x, o.y))
      dibujar(
        g,
        w,
        h,
        dpr,
        {
          yo: motor.yo,
          miFigura: figura(priv.seat, 0, 0, { yo: true, fantasma: !priv.alive, nombre: t('sala.tu') }),
          // En el apagón, la misma luz para todos los vivos (A-08); el polizón ve lo demás como siluetas.
          radio: radioDibujo(motor.ultimo.radio, pub.sabotage?.kind === 'luces', !priv.alive),
          siluetas: pub.sabotage?.kind === 'luces' && priv.alive,
          otros,
          cuerpos,
          tareas: priv.tasks.filter((x) => !x.done),
          // Los ductos se ven para todos: dibujarlos solo al polizón lo delataría de reojo.
          ductos: true,
          cerrado,
          alarma: pub.sabotage?.kind === 'alarma',
          luces: pub.sabotage?.kind === 'luces',
          muros: solido(cerrado),
          t: ahora,
          quieto: quieto(),
        },
      )
      ritmo.costo(ahora, performance.now() - t0)
      // Posición, joystick y cuadros por segundo a la vista de las pruebas (y de quien depure), unas 4 veces por segundo.
      if (ahora - marcado > 250) {
        marcado = ahora
        canvas.dataset.yo = `${motor.yo.x.toFixed(2)},${motor.yo.y.toFixed(2)}`
        canvas.dataset.joystick = `${motor.joystick.x.toFixed(2)},${motor.joystick.y.toFixed(2)}`
        canvas.dataset.fps = String(ritmo.meta)
      }
    }
    id = requestAnimationFrame(cuadro)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
    }
  }, [])

  return <canvas ref={ref} className="pzr-lienzo" role="img" aria-label={t('polizonRt.mapa', { cuarto: props.aqui ? roomName(props.aqui) : t('polizonRt.pasillo') })} />
}
