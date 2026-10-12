// Los cinco retos de las tareas de Polizón, cada uno con su dibujo y su gesto, sin instrucciones escritas: el dibujo
// dice qué hacer. Los usan las dos versiones de Polizón (por cuartos y en tiempo real). Cada reto avisa con `onListo`
// una sola vez, cuando se completa; la duración mínima la cuida quien lo muestra.
import { t } from '@recreo/ui'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react'

export interface RetoProps {
  /** Semilla para acomodar el reto (la estación); el mismo lugar se ve igual cada vez. */
  semilla: string
  onListo: () => void
}

interface Punto {
  x: number
  y: number
}

const AMBAR = '#f2c46d'
const OK = '#7fdcaa'
const ALERTA = '#ff7a7a'
const FONDO = '#141a33'
const BORDE = 'rgba(255,255,255,0.14)'

/** Revuelve con una semilla sencilla, para que el orden en pantalla no cambie en cada dibujo. */
export function revuelto<T>(items: T[], semilla: string): T[] {
  let h = 2166136261
  for (const c of semilla) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const out = items.map((x, i) => ({ x, k: Math.imul(h ^ ((i + 1) * 2654435761), 2246822519) >>> 0 }))
  return out.sort((a, b) => a.k - b.k).map((o) => o.x)
}

const dist = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)

/** Pasa la posición del dedo a coordenadas del dibujo. */
function usePunto(ref: RefObject<SVGSVGElement | null>) {
  return (e: { clientX: number; clientY: number }): Punto => {
    const m = ref.current?.getScreenCTM()
    if (!m) return { x: 0, y: 0 }
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return { x: p.x, y: p.y }
  }
}

/** Llama `onListo` una sola vez cuando `listo` se vuelve cierto. */
function useAviso(listo: boolean, onListo: () => void) {
  const dado = useRef(false)
  useEffect(() => {
    if (listo && !dado.current) {
      dado.current = true
      onListo()
    }
  }, [listo, onListo])
}

const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

function Lienzo({ refSvg, alto, etiqueta, listo, children, ...handlers }: {
  refSvg: RefObject<SVGSVGElement | null>
  alto: number
  etiqueta: string
  listo: boolean
  children: ReactNode
  onPointerDown?: (e: PointerEvent<SVGSVGElement>) => void
  onPointerMove?: (e: PointerEvent<SVGSVGElement>) => void
  onPointerUp?: (e: PointerEvent<SVGSVGElement>) => void
}) {
  return (
    <svg
      ref={refSvg}
      className={`pz-reto-lienzo${listo ? ' listo' : ''}`}
      viewBox={`0 0 320 ${alto}`}
      role="group"
      aria-label={etiqueta}
      onPointerDown={handlers.onPointerDown}
      onPointerMove={handlers.onPointerMove}
      onPointerUp={handlers.onPointerUp}
      onPointerCancel={handlers.onPointerUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      <defs>
        <radialGradient id="reto-luz" cx="50%" cy="0%" r="90%">
          <stop offset="0%" stopColor="rgba(242,196,109,0.12)" />
          <stop offset="100%" stopColor="rgba(242,196,109,0)" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={320} height={alto} rx={18} fill={FONDO} />
      <rect x={0} y={0} width={320} height={alto} rx={18} fill="url(#reto-luz)" />
      {children}
      <rect x={0.5} y={0.5} width={319} height={alto - 1} rx={18} fill="none" stroke={listo ? OK : BORDE} strokeWidth={listo ? 2 : 1} />
    </svg>
  )
}

// ---------- 1. Cables del proyector: arrastra cada cable a su enchufe (mismo color y forma) ----------

const CABLES = [
  { color: '#f08a8a', forma: 'circulo' },
  { color: '#f2d58a', forma: 'cuadro' },
  { color: '#8fb3f9', forma: 'triangulo' },
  { color: '#8fd6a8', forma: 'rombo' },
] as const

function Forma({ forma, x, y, r, fill, stroke }: { forma: string; x: number; y: number; r: number; fill: string; stroke?: string }) {
  const s = { fill, stroke, strokeWidth: stroke ? 2 : 0 }
  if (forma === 'circulo') return <circle cx={x} cy={y} r={r} {...s} />
  if (forma === 'cuadro') return <rect x={x - r * 0.88} y={y - r * 0.88} width={r * 1.76} height={r * 1.76} rx={3} {...s} />
  if (forma === 'triangulo') return <path d={`M${x} ${y - r} L${x + r} ${y + r * 0.8} L${x - r} ${y + r * 0.8} Z`} strokeLinejoin="round" {...s} />
  return <path d={`M${x} ${y - r} L${x + r} ${y} L${x} ${y + r} L${x - r} ${y} Z`} strokeLinejoin="round" {...s} />
}

const curva = (a: Punto, b: Punto) => `M${a.x} ${a.y} C${a.x + 70} ${a.y}, ${b.x - 70} ${b.y}, ${b.x} ${b.y}`

export function Cables({ semilla, onListo }: RetoProps) {
  const ref = useRef<SVGSVGElement>(null)
  const punto = usePunto(ref)
  const puertos = useMemo(() => revuelto([0, 1, 2, 3], semilla), [semilla])
  const [hechos, setHechos] = useState<number[]>([])
  const [arrastre, setArrastre] = useState<{ i: number; p: Punto; desde: Punto } | null>(null)
  const [elegido, setElegido] = useState<number | null>(null)
  const listo = hechos.length === CABLES.length
  useAviso(listo, onListo)

  const enchufe = (i: number): Punto => ({ x: 52, y: 118 + i * 50 })
  const puerto = (j: number): Punto => ({ x: 270, y: 118 + j * 50 })
  const conectar = (i: number, j: number) => {
    if (puertos[j] === i && !hechos.includes(i)) setHechos((h) => [...h, i])
    setElegido(null)
  }
  const puertoEn = (p: Punto) => [0, 1, 2, 3].find((j) => dist(p, puerto(j)) < 30)

  return (
    <Lienzo
      refSvg={ref}
      alto={330}
      etiqueta={t('polizon.reto.proyector')}
      listo={listo}
      onPointerDown={(e) => {
        const p = punto(e)
        const i = [0, 1, 2, 3].find((k) => !hechos.includes(k) && dist(p, enchufe(k)) < 30)
        if (i !== undefined) {
          ref.current?.setPointerCapture?.(e.pointerId)
          setArrastre({ i, p, desde: p })
          return
        }
        const j = puertoEn(p)
        if (j !== undefined && elegido !== null) conectar(elegido, j)
      }}
      onPointerMove={(e) => arrastre && setArrastre({ ...arrastre, p: punto(e) })}
      onPointerUp={(e) => {
        if (!arrastre) return
        const p = punto(e)
        const j = puertoEn(p)
        if (j !== undefined) conectar(arrastre.i, j)
        else if (dist(p, arrastre.desde) < 8) setElegido(arrastre.i) // un toque: se elige y luego se toca el enchufe
        setArrastre(null)
      }}
    >
      {/* Pantalla del proyector: se ilumina al conectar todo. */}
      <rect x={86} y={20} width={148} height={64} rx={8} fill={listo ? 'rgba(242,196,109,0.22)' : 'rgba(0,0,0,0.35)'} stroke={listo ? AMBAR : BORDE} className="pz-reto-pantalla" />
      {listo && <path d="M120 40 h80 M120 52 h56 M120 64 h68" stroke={AMBAR} strokeWidth={4} strokeLinecap="round" opacity={0.7} />}
      {/* Caja de enchufes del proyector. */}
      <rect x={244} y={92} width={56} height={204} rx={12} fill="rgba(255,255,255,0.05)" stroke={BORDE} />
      {puertos.map((i, j) => {
        const q = puerto(j)
        const c = CABLES[i]!
        return (
          <g key={j} data-puerto={i}>
            <circle cx={q.x} cy={q.y} r={18} fill="rgba(0,0,0,0.45)" />
            <Forma forma={c.forma} x={q.x} y={q.y} r={10} fill={hechos.includes(i) ? c.color : 'none'} stroke={c.color} />
          </g>
        )
      })}
      {/* Cables: salen de la pared a la izquierda. */}
      {CABLES.map((c, i) => {
        const a = enchufe(i)
        const conectado = hechos.includes(i)
        const fin = conectado ? puerto(puertos.indexOf(i)) : arrastre?.i === i ? arrastre.p : a
        return (
          <g key={i} className="pz-reto-cable" data-cable={i}>
            <path d={`M0 ${a.y} H${a.x}`} stroke={c.color} strokeWidth={8} strokeLinecap="round" opacity={0.85} />
            {fin !== a && <path d={curva(a, fin)} stroke={c.color} strokeWidth={8} strokeLinecap="round" fill="none" />}
            <circle cx={fin.x} cy={fin.y} r={elegido === i ? 19 : 16} fill={FONDO} stroke={c.color} strokeWidth={elegido === i ? 3 : 2} />
            <Forma forma={c.forma} x={fin.x} y={fin.y} r={8} fill={c.color} />
          </g>
        )
      })}
    </Lienzo>
  )
}

// ---------- 2. Regar plantas: mantén presionada cada maceta hasta que su planta crezca ----------

const MACETAS = [60, 160, 260]

function Planta({ x, agua, regando }: { x: number; agua: number; regando: boolean }) {
  const alto = 22 + 64 * agua
  const base = 214
  const hoja = 0.5 + agua * 0.7
  return (
    <g>
      {/* Regadera y gotas sobre la maceta que se riega. */}
      {regando && (
        <g className="pz-reto-regadera">
          <path d={`M${x + 18} 46 h34 a6 6 0 0 1 6 6 v22 a6 6 0 0 1 -6 6 h-34 a6 6 0 0 1 -6 -6 v-22 a6 6 0 0 1 6 -6 Z`} fill="rgba(143,179,249,0.25)" stroke="#8fb3f9" strokeWidth={2} />
          <path d={`M${x + 12} 66 L${x - 6} 78`} stroke="#8fb3f9" strokeWidth={5} strokeLinecap="round" />
          {[0, 1, 2].map((k) => (
            <circle key={k} cx={x - 8 + k * 7} cy={92} r={3} fill="#8fb3f9" className="pz-reto-gota" style={{ animationDelay: `${k * 160}ms` }} />
          ))}
        </g>
      )}
      {/* Gota tenue: esta maceta pide agua. */}
      {!regando && agua < 1 && <path d={`M${x} 64 c-7 10 -10 15 -10 20 a10 10 0 0 0 20 0 c0 -5 -3 -10 -10 -20 Z`} fill="#8fb3f9" opacity={0.45} />}
      <path d={`M${x} ${base - 46} V${base - 46 - alto}`} stroke="#8fd6a8" strokeWidth={4} strokeLinecap="round" />
      <ellipse cx={x - 12 * hoja} cy={base - 46 - alto * 0.45} rx={14 * hoja} ry={6 * hoja} fill="#8fd6a8" transform={`rotate(-30 ${x - 12 * hoja} ${base - 46 - alto * 0.45})`} opacity={0.9} />
      <ellipse cx={x + 12 * hoja} cy={base - 46 - alto * 0.7} rx={14 * hoja} ry={6 * hoja} fill="#8fd6a8" transform={`rotate(30 ${x + 12 * hoja} ${base - 46 - alto * 0.7})`} opacity={0.9} />
      {agua >= 1 && <circle cx={x} cy={base - 50 - alto} r={9} fill={AMBAR} className="pz-reto-flor" />}
      {/* Maceta. */}
      <path d={`M${x - 34} ${base - 46} h68 l-8 46 h-52 Z`} fill="#3a2f55" stroke={BORDE} />
      {/* Agua de la maceta. */}
      <rect x={x - 30} y={base + 12} width={60} height={6} rx={3} fill="rgba(255,255,255,0.1)" />
      <rect x={x - 30} y={base + 12} width={60 * agua} height={6} rx={3} fill={agua >= 1 ? OK : '#8fb3f9'} />
    </g>
  )
}

export function Plantas({ onListo }: RetoProps) {
  const ref = useRef<SVGSVGElement>(null)
  const punto = usePunto(ref)
  const [agua, setAgua] = useState([0, 0, 0])
  const [regando, setRegandoEstado] = useState<number | null>(null)
  // El llenado depende del tiempo con la maceta presionada (1.3 s), no de cuántos cuadros se dibujaron.
  const inicio = useRef<{ i: number; t0: number; base: number } | null>(null)
  const listo = agua.every((a) => a >= 1)
  useAviso(listo, onListo)

  const medir = () => {
    const r = inicio.current
    if (!r) return
    const v = Math.min(1, r.base + (performance.now() - r.t0) / 1300)
    setAgua((a) => a.map((x, k) => (k === r.i ? v : x)))
  }
  const setRegando = (next: number | null | ((r: number | null) => number | null)) => {
    const actual = inicio.current?.i ?? null
    const i = typeof next === 'function' ? next(actual) : next
    if (i === actual) return
    medir()
    inicio.current = i === null ? null : { i, t0: performance.now(), base: agua[i] ?? 0 }
    setRegandoEstado(i)
  }

  // Mientras se riega, se vuelve a medir en cada cuadro para que la planta crezca a la vista.
  useEffect(() => {
    if (regando === null) return
    let id = 0
    const paso = () => {
      medir()
      id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [regando])

  const tecla = (i: number) => (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      setRegando(e.type === 'keydown' ? i : null)
    }
  }

  return (
    <Lienzo
      refSvg={ref}
      alto={250}
      etiqueta={t('polizon.reto.plantas')}
      listo={listo}
      onPointerDown={(e) => {
        const p = punto(e)
        const i = MACETAS.findIndex((x) => Math.abs(p.x - x) < 48 && p.y > 40)
        if (i >= 0 && agua[i]! < 1) {
          ref.current?.setPointerCapture?.(e.pointerId)
          setRegando(i)
        }
      }}
      onPointerUp={() => setRegando(null)}
    >
      {MACETAS.map((x, i) => (
        <g key={i} role="button" tabIndex={0} aria-label={t('polizon.reto.maceta', { n: i + 1 })} aria-pressed={agua[i]! >= 1} onKeyDown={tecla(i)} onKeyUp={tecla(i)} onBlur={() => setRegando((r) => (r === i ? null : r))} data-maceta={i}>
          <rect x={x - 48} y={30} width={96} height={210} fill="transparent" />
          <Planta x={x} agua={agua[i]!} regando={regando === i && agua[i]! < 1} />
        </g>
      ))}
    </Lienzo>
  )
}

// ---------- 3. Sacar copias: botón verde, sale una hoja, tómala y ponla en el monton (4 hojas) ----------

const HOJAS = 4

export function Copias({ onListo }: RetoProps) {
  const [monton, setMonton] = useState(0)
  const [estado, setEstado] = useState<'quieta' | 'imprime' | 'hoja'>('quieta')
  const listo = monton >= HOJAS
  useAviso(listo, onListo)
  useEffect(() => {
    if (estado !== 'imprime') return
    const id = setTimeout(() => setEstado('hoja'), 700)
    return () => clearTimeout(id)
  }, [estado])
  const ref = useRef<SVGSVGElement>(null)

  return (
    <Lienzo refSvg={ref} alto={290} etiqueta={t('polizon.reto.copias')} listo={listo}>
      {/* Copiadora. */}
      <rect x={60} y={40} width={200} height={26} rx={6} fill="#2c2f55" stroke={BORDE} />
      <rect x={50} y={64} width={220} height={104} rx={12} fill="#232747" stroke={BORDE} />
      <rect x={80} y={84} width={100} height={8} rx={4} fill="rgba(255,255,255,0.08)" />
      <rect x={80} y={100} width={70} height={8} rx={4} fill="rgba(255,255,255,0.06)" />
      <rect x={18} y={140} width={56} height={10} rx={4} fill="rgba(0,0,0,0.4)" />
      {/* Luz de la copiadora mientras imprime. */}
      <circle cx={196} cy={90} r={5} fill={estado === 'imprime' ? AMBAR : 'rgba(255,255,255,0.2)'} />
      {/* Botón verde. */}
      <g
        role="button"
        tabIndex={0}
        aria-label={t('polizon.reto.copiar')}
        aria-disabled={estado !== 'quieta' || listo}
        className="pz-reto-boton"
        onClick={() => estado === 'quieta' && !listo && setEstado('imprime')}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), estado === 'quieta' && !listo && setEstado('imprime'))}
        data-boton="copiar"
      >
        <circle cx={228} cy={116} r={26} fill="transparent" />
        <circle cx={228} cy={116} r={17} fill={estado === 'quieta' && !listo ? OK : 'rgba(127,220,170,0.25)'} stroke="rgba(255,255,255,0.3)" strokeWidth={2} />
      </g>
      {/* La hoja que sale por la bandeja. */}
      {estado === 'hoja' && (
        <g
          role="button"
          tabIndex={0}
          aria-label={t('polizon.reto.hoja')}
          className="pz-reto-hoja"
          onClick={() => (setMonton((n) => n + 1), setEstado('quieta'))}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), setMonton((n) => n + 1), setEstado('quieta'))}
          data-hoja
        >
          <rect x={8} y={120} width={70} height={90} fill="transparent" />
          <rect x={20} y={128} width={50} height={64} rx={3} fill="#f4f1ea" />
          <path d="M28 142 h34 M28 152 h28 M28 162 h32 M28 172 h20" stroke="rgba(20,26,51,0.35)" strokeWidth={3} strokeLinecap="round" />
        </g>
      )}
      {/* Montón: los lugares vacíos dicen cuántas faltan. */}
      {Array.from({ length: HOJAS }, (_, k) => (
        <rect
          key={k}
          x={150 + k * 3}
          y={232 - k * 8}
          width={64}
          height={40}
          rx={3}
          fill={k < monton ? '#f4f1ea' : 'none'}
          stroke={k < monton ? 'rgba(20,26,51,0.25)' : 'rgba(255,255,255,0.22)'}
          strokeDasharray={k < monton ? undefined : '4 4'}
        />
      ))}
    </Lienzo>
  )
}

// ---------- 4. Deslizar la credencial: ni muy rápido ni muy lento ----------

const INICIO = 16
const FIN = 214
const LENTO = 1600
const RAPIDO = 450

export function Credencial({ onListo }: RetoProps) {
  const ref = useRef<SVGSVGElement>(null)
  const punto = usePunto(ref)
  const [x, setX] = useState(INICIO)
  const [luz, setLuz] = useState<'espera' | 'ok' | 'rapido' | 'lento'>('espera')
  const arrastre = useRef<{ x0: number; c0: number; t0: number | null } | null>(null)
  const listo = luz === 'ok'
  useAviso(listo, onListo)

  const soltar = () => {
    arrastre.current = null
    if (!listo) setX(INICIO)
  }

  return (
    <Lienzo
      refSvg={ref}
      alto={200}
      etiqueta={t('polizon.reto.credencial')}
      listo={listo}
      onPointerDown={(e) => {
        if (listo) return
        const p = punto(e)
        if (p.x < x - 6 || p.x > x + 96 || p.y < 70 || p.y > 150) return
        ref.current?.setPointerCapture?.(e.pointerId)
        arrastre.current = { x0: p.x, c0: x, t0: null }
      }}
      onPointerMove={(e) => {
        const a = arrastre.current
        if (!a || listo) return
        const nx = Math.max(INICIO, Math.min(FIN, a.c0 + punto(e).x - a.x0))
        // El tiempo cuenta desde que la credencial se mueve.
        if (a.t0 === null && nx > INICIO + 4) a.t0 = performance.now()
        setX(nx)
        if (nx >= FIN && a.t0 !== null) {
          const dt = performance.now() - a.t0
          setLuz(dt < RAPIDO ? 'rapido' : dt > LENTO ? 'lento' : 'ok')
          arrastre.current = null
          if (dt < RAPIDO || dt > LENTO) setTimeout(() => setX(INICIO), quieto() ? 0 : 250)
        }
      }}
      onPointerUp={soltar}
    >
      {/* Lector: ranura y luz. */}
      <rect x={10} y={56} width={300} height={22} rx={8} fill="#2c2f55" stroke={BORDE} />
      <rect x={18} y={66} width={284} height={3} rx={1.5} fill="rgba(0,0,0,0.6)" />
      <circle cx={286} cy={30} r={11} fill={luz === 'ok' ? OK : luz === 'espera' ? 'rgba(255,255,255,0.18)' : ALERTA} className="pz-reto-luz" />
      {(luz === 'rapido' || luz === 'lento') && (
        <text x={266} y={35} textAnchor="end" fontSize={15} fill={ALERTA} fontWeight={600} role="status">
          {t(luz === 'rapido' ? 'polizon.reto.muyRapido' : 'polizon.reto.muyLento')}
        </text>
      )}
      {/* Flecha tenue que dice hacia dónde. */}
      <path d="M40 176 H270 M256 166 L270 176 L256 186" stroke="rgba(255,255,255,0.18)" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Credencial. */}
      <g transform={`translate(${x} 70)`} className="pz-reto-credencial" data-credencial>
        <rect width={90} height={58} rx={7} fill="#e9e4f7" />
        <rect width={90} height={14} rx={7} fill="#b9a2f5" />
        <rect y={8} width={90} height={6} fill="#b9a2f5" />
        <circle cx={22} cy={36} r={10} fill="#8fb3f9" />
        <path d="M40 30 h38 M40 40 h28" stroke="rgba(20,26,51,0.35)" strokeWidth={4} strokeLinecap="round" />
      </g>
    </Lienzo>
  )
}

// ---------- 5. Borrar el pizarrón: frota cada garabato hasta que desaparezca ----------

const GARABATOS = [
  'M-26 6 q8 -22 16 0 t16 0 t16 0',
  'M-22 -14 L22 -14 M0 -14 V18',
  'M-20 14 L0 -18 L20 14 Z',
  'M-24 0 a24 14 0 1 0 48 0 a24 14 0 1 0 -48 0',
  'M-24 -10 h18 M-15 -19 v18 M6 -10 h18 M-24 12 l48 0',
  'M-22 16 c6 -40 38 -40 44 0',
]

export function Pizarron({ semilla, onListo }: RetoProps) {
  const ref = useRef<SVGSVGElement>(null)
  const punto = usePunto(ref)
  const formas = useMemo(() => revuelto(GARABATOS, semilla), [semilla])
  const lugares = useMemo(() => formas.map((_, i) => ({ x: 64 + (i % 3) * 96, y: 70 + Math.floor(i / 3) * 80 })), [formas])
  const [tinta, setTinta] = useState(() => formas.map(() => 1))
  const [borrador, setBorrador] = useState<Punto | null>(null)
  const listo = tinta.every((v) => v <= 0)
  useAviso(listo, onListo)

  const frotar = (p: Punto, antes: Punto | null) => {
    const recorrido = antes ? dist(p, antes) : 0
    if (recorrido === 0) return
    setTinta((ts) => ts.map((v, i) => (dist(p, lugares[i]!) < 44 ? Math.max(0, v - Math.min(0.25, recorrido / 160)) : v)))
  }

  return (
    <Lienzo
      refSvg={ref}
      alto={230}
      etiqueta={t('polizon.reto.pizarron')}
      listo={listo}
      onPointerDown={(e) => {
        ref.current?.setPointerCapture?.(e.pointerId)
        setBorrador(punto(e))
      }}
      onPointerMove={(e) => {
        if (!borrador) return
        const p = punto(e)
        frotar(p, borrador)
        setBorrador(p)
      }}
      onPointerUp={() => setBorrador(null)}
    >
      {/* Pizarrón con marco. */}
      <rect x={14} y={18} width={292} height={176} rx={10} fill="#16302f" stroke="rgba(255,255,255,0.12)" strokeWidth={6} />
      <rect x={100} y={196} width={120} height={8} rx={4} fill="rgba(255,255,255,0.12)" />
      {formas.map((d, i) => (
        <path
          key={i}
          d={d}
          transform={`translate(${lugares[i]!.x} ${lugares[i]!.y})`}
          fill="none"
          stroke="#f4f1ea"
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.85 * tinta[i]!}
          data-garabato={i}
        />
      ))}
      {/* Borrador bajo el dedo. */}
      {borrador && (
        <g transform={`translate(${borrador.x} ${borrador.y})`} pointerEvents="none">
          <rect x={-26} y={-14} width={52} height={28} rx={5} fill="#3a2f55" stroke={BORDE} />
          <rect x={-26} y={6} width={52} height={8} rx={3} fill="#b9a2f5" opacity={0.7} />
        </g>
      )}
    </Lienzo>
  )
}

export const RETOS = { proyector: Cables, plantas: Plantas, copias: Copias, credencial: Credencial, pizarron: Pizarron } as const
