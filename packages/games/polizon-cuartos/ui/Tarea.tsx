// Reto de cada tarea en el celular. Es el mismo para la tripulación y el polizón (que solo lo finge), así
// nadie se delata por cómo toca la pantalla. Se termina al completar el reto y cumplir la duración mínima.
import { t } from '@recreo/ui'
import { useEffect, useMemo, useState } from 'react'
import type { TaskType } from '../rules.ts'

/** Las fichas de cada reto y si se tocan en orden. */
const CHALLENGES: Record<TaskType, { items: string[]; ordered: boolean }> = {
  copias: { items: ['1', '2', '3', '4'], ordered: true },
  proyector: { items: ['🔴', '🟡', '🔵', '🟢'], ordered: true },
  plantas: { items: ['💧', '💧', '💧', '💧', '💧'], ordered: false },
  libros: { items: ['1', '2', '3', '4', '5', '6'], ordered: true },
  pizarron: { items: ['▒', '▒', '▒', '▒', '▒', '▒'], ordered: false },
}

/** Revuelve con una semilla sencilla, para que el orden en pantalla no cambie en cada dibujo. */
function shuffled<T>(items: T[], seed: string): T[] {
  let h = 0
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const out = items.map((x, i) => ({ x, i, k: ((h ^ (i * 2654435761)) >>> 0) % 997 }))
  return out.sort((a, b) => a.k - b.k).map((o) => o.x)
}

export function TaskChallenge({ type, spot, readyAt, now, busy, onFinish }: { type: TaskType; spot: string; readyAt: number; now: () => number; busy: boolean; onFinish: () => void }) {
  const { items, ordered } = CHALLENGES[type]
  const order = useMemo(() => shuffled(items.map((label, i) => ({ label, i })), spot), [items, spot])
  const [hit, setHit] = useState<number[]>([])
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])
  useEffect(() => setHit([]), [spot])

  const solved = hit.length === items.length
  const left = Math.max(0, readyAt - now())
  const tap = (i: number) => {
    if (hit.includes(i)) return
    if (ordered && i !== hit.length) return void setHit([])
    setHit([...hit, i])
  }
  return (
    <section className="panel pz-task" data-testid="pz-reto">
      <h3>{t(`polizon.tarea.${type}`)}</h3>
      <p className="muted">{t(`polizon.reto.${type}`)}</p>
      <div className="pz-tiles">
        {order.map(({ label, i }) => (
          <button key={i} type="button" className={`pz-tile${hit.includes(i) ? ' done' : ''}`} onClick={() => tap(i)} aria-pressed={hit.includes(i)} aria-label={t('polizon.ficha', { n: i + 1 })}>
            {label}
          </button>
        ))}
      </div>
      <button className="btn primary" disabled={busy || !solved || left > 0} onClick={onFinish}>
        {left > 0 ? t('polizon.terminarEn', { s: Math.ceil(left / 1000) }) : t('polizon.terminar')}
      </button>
    </section>
  )
}
