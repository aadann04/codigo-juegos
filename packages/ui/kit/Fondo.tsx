// Fondo nocturno de toda la app: cielo con estrellas, luna, nubes y colinas con contorno de tinta.
// Se anima solo en computadoras (sin pantalla táctil como puntero principal); en celulares y tabletas queda quieto para no gastar batería.
// Durante una partida se pausa (ver usePartida) y con «reducir movimiento» no se mueve.
import { useEffect, useState } from 'react'

function puedeAnimar(): boolean {
  if (typeof matchMedia !== 'function') return false
  return !matchMedia('(pointer: coarse)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function Fondo() {
  const [animado, setAnimado] = useState(false)
  useEffect(() => setAnimado(puedeAnimar()), [])
  return (
    <div className={`k-fondo${animado ? ' animado' : ''}`} aria-hidden="true" data-testid="fondo">
      <div className="k-estrellas a" />
      <div className="k-estrellas b" />
      <svg className="k-luna" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" fill="#ffe7a3" stroke="#0d0822" strokeWidth="5" />
        <circle cx="34" cy="38" r="8" fill="#f5cf6e" />
        <circle cx="62" cy="62" r="11" fill="#f5cf6e" />
        <circle cx="66" cy="30" r="5" fill="#f5cf6e" />
        <path d="M18 60 a34 34 0 0 0 52 22" fill="none" stroke="#fff6d6" strokeWidth="5" strokeLinecap="round" opacity="0.7" />
      </svg>
      <svg className="k-nubes" viewBox="0 0 2000 200" preserveAspectRatio="none">
        <Nube x={120} y={60} s={1} />
        <Nube x={620} y={110} s={0.7} />
        <Nube x={1120} y={60} s={1} />
        <Nube x={1620} y={110} s={0.7} />
      </svg>
      <svg className="k-colinas" viewBox="0 0 1000 200" preserveAspectRatio="none">
        <path d="M0 90 C120 40 220 40 330 85 S560 140 680 80 S880 30 1000 70 V200 H0Z" fill="#2c1b5c" stroke="#0d0822" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <path d="M0 140 C160 100 300 110 430 135 S700 170 820 130 S940 110 1000 120 V200 H0Z" fill="#1f1346" stroke="#0d0822" strokeWidth="5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  )
}

function Nube({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="#4a3a86" stroke="#0d0822" strokeWidth="5">
      <path d="M0 50 a30 30 0 0 1 40 -28 a42 42 0 0 1 78 -6 a30 30 0 0 1 52 22 a22 22 0 0 1 -4 42 H8 a22 22 0 0 1 -8 -30Z" />
    </g>
  )
}

/** Marca que hay una partida en curso: el fondo se pausa. */
export function usePartida(activa: boolean): void {
  useEffect(() => {
    const root = document.documentElement
    if (activa) root.dataset.partida = ''
    else delete root.dataset.partida
    return () => {
      delete root.dataset.partida
    }
  }, [activa])
}
