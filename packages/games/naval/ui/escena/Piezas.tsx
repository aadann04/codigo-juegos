// Piezas de la capa de juego de Batalla naval con el estilo nuevo (SVG, encima del lienzo): la red con boyas, los
// barcos vistos desde arriba y lo que deja cada tiro. Coordenadas de casilla (1 casilla = 1 unidad); los contornos
// tienen grosor fijo en pantalla (`vector-effect` en el CSS). Las clases y `data-barco` son las mismas que antes:
// las E2E y lo de reojo no cambian. El barco hundido se ladea, el agua le cubre la popa, queda quemado y, en la
// pantalla principal, deja restos flotando.
import { useId, type CSSProperties } from 'react'
import { FLEET, SIZE, type Shot } from '../../rules.ts'
import type { BarcoDibujo } from '../Mar.tsx'

/** El mismo color más oscuro, para el contorno y la sombra de la bandera. */
function oscuro(c: string, f: number): string {
  const n = Number.parseInt(c.slice(1), 16)
  const canal = (s: number) => Math.round(((n >> s) & 255) * f)
  return `rgb(${canal(16)} ${canal(8)} ${canal(0)})`
}

const BOYAS = [0, SIZE / 2, SIZE].flatMap((y) => [0, SIZE / 2, SIZE].map((x) => [x, y] as const)).filter(([x, y]) => x !== SIZE / 2 || y !== SIZE / 2)

/** Red de cuerda sobre el agua: marco grueso, líneas entre casillas y boyas en las esquinas y a la mitad. */
export function Red() {
  const lineas = Array.from({ length: SIZE - 1 }, (_, i) => i + 1)
  return (
    <g className="naval-red">
      {lineas.map((i) => (
        <g key={i}>
          <line x1={i} y1={0} x2={i} y2={SIZE} />
          <line x1={0} y1={i} x2={SIZE} y2={i} />
        </g>
      ))}
      <rect className="naval-red-marco-borde" x={-0.04} y={-0.04} width={SIZE + 0.08} height={SIZE + 0.08} rx={0.12} />
      <rect className="naval-red-marco" x={-0.04} y={-0.04} width={SIZE + 0.08} height={SIZE + 0.08} rx={0.12} />
      {BOYAS.map(([x, y]) => (
        <g key={`${x},${y}`} className="naval-boya">
          <circle cx={x - 0.04 + (x / SIZE) * 0.08} cy={y - 0.04 + (y / SIZE) * 0.08} r={0.17} />
          <circle className="naval-boya-brillo" cx={x - 0.09 + (x / SIZE) * 0.08} cy={y - 0.09 + (y / SIZE) * 0.08} r={0.06} />
        </g>
      ))}
    </g>
  )
}

/** Casco visto desde arriba, de largo `L` y ancho `a`, con la proa a la derecha. */
function casco(L: number, a: number, redondo = false): string {
  const arriba = 0.5 - a / 2
  const abajo = 0.5 + a / 2
  if (redondo) return `M 0.12 0.5 Q 0.12 ${arriba} ${L / 2} ${arriba} Q ${L - 0.12} ${arriba} ${L - 0.08} 0.5 Q ${L - 0.12} ${abajo} ${L / 2} ${abajo} Q 0.12 ${abajo} 0.12 0.5 Z`
  return `M 0.14 ${arriba + 0.06} Q 0.1 0.5 0.14 ${abajo - 0.06} Q 0.16 ${abajo} 0.32 ${abajo} L ${L - 0.72} ${abajo} Q ${L - 0.22} ${abajo - 0.02} ${L - 0.06} 0.5 Q ${L - 0.22} ${arriba + 0.02} ${L - 0.72} ${arriba} L 0.32 ${arriba} Q 0.16 ${arriba} 0.14 ${arriba + 0.06} Z`
}

/** La sombra dura del casco: la franja del lado de abajo (la luz viene de arriba a la izquierda). */
function sombra(L: number, a: number): string {
  const abajo = 0.5 + a / 2
  return `M 0.13 0.58 L ${L - 0.3} 0.58 Q ${L - 0.14} 0.56 ${L - 0.08} 0.53 Q ${L - 0.22} ${abajo - 0.02} ${L - 0.72} ${abajo} L 0.32 ${abajo} Q 0.16 ${abajo} 0.14 ${abajo - 0.06} Z`
}

function Torreta({ u, haciaProa = true }: { u: number; haciaProa?: boolean }) {
  return (
    <g className="b-torreta">
      <rect className="b-borde" x={haciaProa ? u : u - 0.34} y={0.46} width={0.34} height={0.08} rx={0.03} />
      <circle className="b-borde" cx={u} cy={0.5} r={0.15} />
    </g>
  )
}

function Bandera({ u, color }: { u: number; color: string }) {
  return (
    <g className="b-bandera">
      <path className="b-tela" d={`M ${u} 0.3 L ${u - 0.36} 0.27 Q ${u - 0.3} 0.36 ${u - 0.37} 0.45 L ${u} 0.43 Z`} style={{ fill: color, stroke: oscuro(color, 0.45) }} />
      <path d={`M ${u - 0.18} 0.285 L ${u - 0.36} 0.27 Q ${u - 0.3} 0.36 ${u - 0.37} 0.45 L ${u - 0.18} 0.44 Z`} style={{ fill: oscuro(color, 0.78) }} />
      <circle className="b-borde b-mastil" cx={u} cy={0.36} r={0.06} />
    </g>
  )
}

/** Restos que flotan junto a un barco hundido, en sus coordenadas (proa a la derecha). */
const RESTOS = [
  { tipo: 'tabla', u: (L: number) => L + 0.22, v: 0.12, giro: 24 },
  { tipo: 'barril', u: (L: number) => L * 0.36, v: 1.16, giro: 0 },
  { tipo: 'salvavidas', u: () => -0.24, v: 0.86, giro: 0 },
  { tipo: 'tabla', u: (L: number) => L * 0.72, v: -0.2, giro: -14 },
] as const

function Resto({ tipo, giro, i }: { tipo: (typeof RESTOS)[number]['tipo']; giro: number; i: number }) {
  return (
    <g className="b-resto" style={{ '--n-resto': i } as CSSProperties}>
      <g transform={`rotate(${giro})`}>
        {tipo === 'tabla' && (
          <>
            <rect className="b-madera" x={-0.26} y={-0.07} width={0.52} height={0.14} rx={0.03} />
            <line className="b-veta" x1={-0.16} y1={0} x2={0.12} y2={0} />
          </>
        )}
        {tipo === 'barril' && (
          <>
            <rect className="b-madera" x={-0.16} y={-0.12} width={0.32} height={0.24} rx={0.08} />
            <line className="b-veta" x1={-0.06} y1={-0.12} x2={-0.06} y2={0.12} />
            <line className="b-veta" x1={0.06} y1={-0.12} x2={0.06} y2={0.12} />
          </>
        )}
        {tipo === 'salvavidas' && (
          <>
            <circle className="b-salvavidas" r={0.13} />
            <circle className="b-salvavidas-franjas" r={0.13} />
            <circle className="b-salvavidas-hueco" r={0.055} />
          </>
        )}
      </g>
    </g>
  )
}

/** Del sistema del barco (u a lo largo, v a lo ancho) al tablero, para no dejar restos fuera de la red. */
const enTablero = (b: BarcoDibujo, u: number, v: number) => (b.horizontal ? { x: b.x + u, y: b.y + v } : { x: b.x + 1 - v, y: b.y + u })

/** El barco hundido: casco quemado y roto, el mástil caído y el agua cubriéndole la popa. Va dentro de la escora. */
function Hundido({ L, a, forma }: { L: number; a: number; forma: string }) {
  // El agua y la espuma se recortan con la forma del casco: solo cubren la popa, no el mar de alrededor.
  const recorte = `hundido-${useId().replace(/[^\w-]/g, '')}`
  const agua = L * 0.4
  const ola = `M -0.3 -0.3 L ${agua} -0.3 Q ${agua + 0.16} 0.1 ${agua - 0.04} 0.32 Q ${agua - 0.2} 0.5 ${agua + 0.06} 0.7 Q ${agua + 0.22} 0.95 ${agua} 1.3 L -0.3 1.3 Z`
  const espuma = `M ${agua} -0.02 Q ${agua + 0.16} 0.1 ${agua - 0.04} 0.32 Q ${agua - 0.2} 0.5 ${agua + 0.06} 0.7 Q ${agua + 0.22} 0.95 ${agua + 0.02} 1.02`
  return (
    <>
      <path className="b-casco hundido" d={forma} />
      <path className="b-sombra hundido" d={sombra(L, a)} />
      {Array.from({ length: L }, (_, k) => (
        <circle key={k} className="b-quemado" cx={k + 0.5 + (k % 2 ? 0.08 : -0.06)} cy={0.5 + (k % 2 ? -0.06 : 0.05)} r={k % 2 ? 0.15 : 0.19} />
      ))}
      <path className="b-grieta" d={`M ${L * 0.55} ${0.5 - a / 2} L ${L * 0.6} 0.42 L ${L * 0.52} 0.55 L ${L * 0.6} ${0.5 + a / 2}`} />
      <path className="b-borde b-contorno" d={forma} />
      <line className="b-mastil-caido" x1={L / 2} y1={0.5} x2={L / 2 + 0.55} y2={0.5 + a / 2 + 0.2} />
      <clipPath id={recorte}>
        <path d={forma} />
      </clipPath>
      <g clipPath={`url(#${recorte})`}>
        <path className="b-agua-encima" d={ola} />
        <path className="b-espuma" d={espuma} />
      </g>
    </>
  )
}

/** Un barco en caricatura: cada uno de la flota tiene su forma (portaaviones, acorazado, crucero, submarino, destructor). */
export function BarcoCaricatura({ b, color = '#f4a27a', restos = false, nuevo = false }: { b: BarcoDibujo; color?: string | undefined; restos?: boolean; nuevo?: boolean }) {
  const L = b.size
  const tipo = b.i ?? FLEET.indexOf(b.size as (typeof FLEET)[number])
  const pos = b.horizontal ? `translate(${b.x} ${b.y})` : `translate(${b.x + 1} ${b.y}) rotate(90)`
  const sub = tipo === 3
  const a = tipo === 0 ? 0.74 : tipo === 4 ? 0.56 : sub ? 0.5 : 0.64
  const forma = casco(L, a, sub)
  if (b.clase === 'hundido') {
    return (
      <g className={`naval-barco hundido piloto${nuevo ? ' nuevo' : ''}`} data-barco={`${b.x},${b.y},${b.horizontal ? 'h' : 'v'},${b.size}`}>
        <g transform={pos}>
          {restos &&
            RESTOS.map((r, i) => {
              const u = r.u(L)
              const c = enTablero(b, u, r.v)
              return c.x > 0.15 && c.x < SIZE - 0.15 && c.y > 0.15 && c.y < SIZE - 0.15 ? (
                <g key={i} transform={`translate(${u} ${r.v})`}>
                  <Resto tipo={r.tipo} giro={r.giro} i={i} />
                </g>
              ) : null
            })}
          <g className="b-escora">
            <Hundido L={L} a={a} forma={forma} />
          </g>
          <g className="b-humareda">
            <circle className="b-humo" cx={L * 0.62} cy={0.32} r={0.16} />
            <circle className="b-humo" cx={L * 0.62 + 0.18} cy={0.08} r={0.12} />
          </g>
        </g>
      </g>
    )
  }
  return (
    <g className={`naval-barco ${b.clase} piloto`} data-barco={`${b.x},${b.y},${b.horizontal ? 'h' : 'v'},${b.size}`}>
      <g transform={pos}>
        <path className="b-agua" d={forma} transform="translate(0.06 0.1)" />
        <path className={`b-casco${sub ? ' sub' : ''}`} d={forma} />
        {!sub && <path className="b-sombra" d={sombra(L, a)} />}
        <path className="b-borde b-contorno" d={forma} />
        {tipo === 0 && (
          <>
            <rect className="b-pista" x={0.34} y={0.24} width={L - 1.1} height={0.52} rx={0.06} />
            <line className="b-raya" x1={0.5} y1={0.5} x2={L - 0.9} y2={0.5} />
            <rect className="b-borde b-puente" x={L * 0.58} y={0.08} width={0.48} height={0.2} rx={0.04} />
            <Bandera u={L * 0.58 + 0.12} color={color} />
          </>
        )}
        {(tipo === 1 || tipo === 2 || tipo === 4) && (
          <>
            <Torreta u={L - (tipo === 4 ? 0.5 : 0.72)} />
            {tipo === 1 && <Torreta u={0.62} haciaProa={false} />}
            <rect className="b-borde b-puente" x={L / 2 - 0.3} y={0.32} width={0.5} height={0.36} rx={0.06} />
            <Bandera u={L / 2 - 0.08} color={color} />
          </>
        )}
        {sub && (
          <>
            <rect className="b-borde b-puente" x={L / 2 - 0.26} y={0.38} width={0.52} height={0.24} rx={0.12} />
            <circle className="b-borde b-periscopio" cx={L / 2 + 0.14} cy={0.5} r={0.05} />
            <Bandera u={L / 2 - 0.14} color={color} />
          </>
        )}
      </g>
    </g>
  )
}

/**
 * Acierto: fuego con humo. Agua: una salpicadura de espuma. Los de la última salva aparecen cuando cae su bala
 * (`orden` en la salva). En un barco hundido no hay fuego: lo que se ve es el barco.
 */
export function TiroCaricatura({ s, nuevo, orden = 0 }: { s: Shot; nuevo: boolean; orden?: number }) {
  const cx = s.x + 0.5
  const cy = s.y + 0.5
  return (
    <g className={`naval-tiro piloto ${s.hit ? 'acierto' : 'agua'}${nuevo ? ' nuevo' : ''}`} style={{ transformOrigin: `${cx}px ${cy}px`, '--n-orden': orden } as CSSProperties}>
      {s.hit ? (
        <g className="naval-fuego" style={{ transformOrigin: `${cx}px ${cy + 0.3}px` }}>
          <circle className="naval-humo" cx={cx + 0.2} cy={cy - 0.34} r={0.13} />
          <circle className="naval-humo" cx={cx + 0.32} cy={cy - 0.5} r={0.09} />
          <path
            className="naval-llama"
            d={`M ${cx} ${cy + 0.32} C ${cx - 0.3} ${cy + 0.3} ${cx - 0.28} ${cy - 0.02} ${cx - 0.1} ${cy - 0.3} C ${cx - 0.06} ${cy - 0.12} ${cx + 0.02} ${cy - 0.1} ${cx + 0.05} ${cy - 0.36} C ${cx + 0.26} ${cy - 0.12} ${cx + 0.32} ${cy + 0.28} ${cx} ${cy + 0.32} Z`}
          />
          <path className="naval-llama-centro" d={`M ${cx} ${cy + 0.27} C ${cx - 0.15} ${cy + 0.26} ${cx - 0.14} ${cy + 0.08} ${cx - 0.03} ${cy - 0.06} C ${cx + 0.02} ${cy + 0.04} ${cx + 0.1} ${cy + 0.02} ${cx + 0.1} ${cy - 0.04} C ${cx + 0.18} ${cy + 0.1} ${cx + 0.16} ${cy + 0.26} ${cx} ${cy + 0.27} Z`} />
        </g>
      ) : (
        <g className="naval-salpicadura">
          <circle className="naval-salpicadura-borde" cx={cx} cy={cy} r={0.25} />
          <circle className="naval-salpicadura-aro" cx={cx} cy={cy} r={0.25} />
          <circle className="naval-salpicadura-gota" cx={cx} cy={cy} r={0.07} />
        </g>
      )}
    </g>
  )
}
