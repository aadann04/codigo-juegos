// Reto de cada tarea en el celular. Es el mismo para la tripulación y el polizón (que solo lo finge), así
// nadie se delata por cómo toca la pantalla. Al completar el reto y cumplir la duración mínima, la tarea se
// termina sola; si el reto se completó antes, se ve cuánto falta.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'
import type { TaskType } from '../rules.ts'
import { RETOS } from './retos/Retos.tsx'

export function TaskChallenge({ type, spot, readyAt, now, busy, onFinish }: { type: TaskType; spot: string; readyAt: number; now: () => number; busy: boolean; onFinish: () => void }) {
  const Reto = RETOS[type]
  const [solved, setSolved] = useState(false)
  const sent = useRef(false)
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])
  useEffect(() => {
    setSolved(false)
    sent.current = false
  }, [spot])
  const left = Math.max(0, readyAt - now())
  useEffect(() => {
    if (solved && left === 0 && !busy && !sent.current) {
      sent.current = true
      onFinish()
    }
  })
  return (
    <section className="panel pz-task" data-testid="pz-reto">
      <h3>{t(`polizon.tarea.${type}`)}</h3>
      <Reto key={spot} semilla={spot} onListo={() => setSolved(true)} />
      {solved && left > 0 && (
        <p className="muted center-text" role="status">
          {t('polizon.terminarEn', { s: Math.ceil(left / 1000) })}
        </p>
      )}
    </section>
  )
}
