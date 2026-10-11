// Avatar dentro de las escenas: el mismo círculo de vidrio con aro del color del jugador que en la sala.
// Variantes: vivo, fantasma (translúcido), cuerpo (gris, caído) y silueta (apagón: sin animal ni nombre).
// Usa los <defs> de DefsEscena (gradiente del vidrio y halo).

export type Variante = 'vivo' | 'fantasma' | 'cuerpo' | 'silueta'

interface Props {
  x: number
  y: number
  r: number
  color?: string
  emoji?: string
  nombre?: string
  variante?: Variante
  /** Tu propio avatar: un halo ámbar suave alrededor. */
  yo?: boolean
  letra?: number
}

export function AvatarSvg({ x, y, r, color = 'rgba(255,255,255,0.5)', emoji = '🙂', nombre, variante = 'vivo', yo = false, letra = 13 }: Props) {
  if (variante === 'silueta') {
    return (
      <g transform={`translate(${x} ${y})`} className="pz-av pz-av-silueta">
        <ellipse cx={0} cy={r * 0.9} rx={r * 0.9} ry={r * 0.3} fill="rgba(0,0,0,0.35)" />
        <circle r={r} fill="rgba(8,10,24,0.85)" stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} />
        <text textAnchor="middle" dominantBaseline="central" fontSize={r * 0.9} fill="rgba(255,255,255,0.35)" fontWeight={500}>
          ?
        </text>
      </g>
    )
  }
  const cuerpo = variante === 'cuerpo'
  return (
    <g transform={`translate(${x} ${y})${cuerpo ? ' rotate(-78)' : ''}`} className={`pz-av pz-av-${variante}`} opacity={variante === 'fantasma' ? 0.45 : 1}>
      <ellipse cx={0} cy={r * 0.92} rx={r * 0.95} ry={r * 0.3} fill="rgba(0,0,0,0.35)" />
      {yo && <circle r={r * 1.45} fill="url(#pz-halo-yo)" />}
      {!cuerpo && <circle r={r * 1.35} fill={color} opacity={0.22} mask="url(#pz-halo-mascara)" />}
      <circle r={r} fill="url(#pz-vidrio)" />
      <circle r={r - 1} fill="none" stroke={cuerpo ? 'rgba(255,122,122,0.55)' : color} strokeWidth={Math.max(2, r * 0.09)} strokeDasharray={cuerpo ? `${r * 0.35} ${r * 0.25}` : undefined} />
      <text textAnchor="middle" dominantBaseline="central" fontSize={r * 1.05} filter={cuerpo ? 'url(#pz-gris)' : undefined} opacity={cuerpo ? 0.7 : 1}>
        {emoji}
      </text>
      {nombre && !cuerpo && (
        <text y={r + letra * 1.15} textAnchor="middle" fontSize={letra} fontWeight={500} fill="rgba(255,255,255,0.85)" className="pz-av-nombre">
          {nombre}
        </text>
      )}
    </g>
  )
}

/** Definiciones compartidas por las escenas: vidrio del avatar, halos, desenfoque, gris y luz de luna para los muebles. */
export function DefsEscena() {
  return (
    <defs>
      <radialGradient id="pz-vidrio" cx="50%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.22} />
        <stop offset="60%" stopColor="#3a4170" stopOpacity={0.55} />
        <stop offset="100%" stopColor="#1a1f3d" stopOpacity={0.85} />
      </radialGradient>
      <radialGradient id="pz-halo-yo">
        <stop offset="45%" stopColor="#f2c46d" stopOpacity={0.35} />
        <stop offset="100%" stopColor="#f2c46d" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="pz-lampara" cx="50%" cy="40%" r="65%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.1} />
        <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      {/* Halo del color del jugador sin desenfoque (es caro): un degradado radial usado como máscara. */}
      <radialGradient id="pz-halo-grad">
        <stop offset="55%" stopColor="#fff" stopOpacity={1} />
        <stop offset="100%" stopColor="#fff" stopOpacity={0} />
      </radialGradient>
      <mask id="pz-halo-mascara" maskContentUnits="objectBoundingBox">
        <rect width={1} height={1} fill="url(#pz-halo-grad)" />
      </mask>
      <filter id="pz-gris">
        <feColorMatrix type="saturate" values="0" />
      </filter>
      {/* Luz de luna: casi sin color, teñido de índigo y más oscuro; los muebles quedan como siluetas con detalle. */}
      <filter id="pz-luna" colorInterpolationFilters="sRGB">
        <feColorMatrix
          type="matrix"
          values="0.13 0.25 0.05 0 0.06
                  0.14 0.27 0.06 0 0.08
                  0.18 0.34 0.08 0 0.14
                  0    0    0    1 0"
        />
      </filter>
    </defs>
  )
}
