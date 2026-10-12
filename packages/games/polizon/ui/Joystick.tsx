// Joystick virtual propio (sin librería): se toca en cualquier lugar de la mitad izquierda y la base aparece
// donde pusiste el dedo. Cada dedo es independiente, así puedes caminar y tocar un botón a la vez.
// Con teclado (flechas o WASD) también se camina.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'

const RADIO = 56

export function Joystick({ onMover }: { onMover: (x: number, y: number) => void }) {
  const [base, setBase] = useState<{ x: number; y: number } | null>(null)
  const [perilla, setPerilla] = useState({ x: 0, y: 0 })
  const dedo = useRef<number | null>(null)
  const zona = useRef<HTMLDivElement>(null)

  const soltar = () => {
    dedo.current = null
    setBase(null)
    setPerilla({ x: 0, y: 0 })
    onMover(0, 0)
  }

  // Teclado: flechas y WASD.
  useEffect(() => {
    const teclas = new Set<string>()
    const mapa: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }
    const avisar = () => {
      let x = 0
      let y = 0
      for (const k of teclas) (x += mapa[k]![0], y += mapa[k]![1])
      const l = Math.hypot(x, y) || 1
      onMover(x / l, y / l)
    }
    const abajo = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (!(k in mapa) || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      e.preventDefault()
      teclas.add(k)
      avisar()
    }
    const arriba = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (teclas.delete(k)) avisar()
    }
    window.addEventListener('keydown', abajo)
    window.addEventListener('keyup', arriba)
    return () => {
      window.removeEventListener('keydown', abajo)
      window.removeEventListener('keyup', arriba)
    }
  }, [onMover])

  return (
    <div
      ref={zona}
      className="pzr-joystick"
      data-testid="pzr-joystick"
      aria-label={t('polizonRt.joystick')}
      role="application"
      onPointerDown={(e) => {
        if (dedo.current !== null) return
        dedo.current = e.pointerId
        zona.current?.setPointerCapture?.(e.pointerId)
        const r = zona.current!.getBoundingClientRect()
        setBase({ x: e.clientX - r.left, y: e.clientY - r.top })
        setPerilla({ x: 0, y: 0 })
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== dedo.current || !base) return
        const r = zona.current!.getBoundingClientRect()
        let dx = e.clientX - r.left - base.x
        let dy = e.clientY - r.top - base.y
        const l = Math.hypot(dx, dy)
        if (l > RADIO) (dx *= RADIO / l, dy *= RADIO / l)
        setPerilla({ x: dx, y: dy })
        onMover(dx / RADIO, dy / RADIO)
      }}
      onPointerUp={(e) => e.pointerId === dedo.current && soltar()}
      onPointerCancel={(e) => e.pointerId === dedo.current && soltar()}
    >
      {base ? (
        <div className="pzr-joy-base" style={{ left: base.x, top: base.y }}>
          <div className="pzr-joy-perilla" style={{ transform: `translate(${perilla.x}px, ${perilla.y}px)` }} />
        </div>
      ) : (
        <div className="pzr-joy-base reposo" aria-hidden="true">
          <div className="pzr-joy-perilla" />
        </div>
      )}
    </div>
  )
}
