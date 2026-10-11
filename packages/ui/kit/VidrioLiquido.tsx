// Vidrio líquido (liquid-glass-js, MIT, en packages/ui/vendor) para 3 a 5 elementos fijos de la pantalla principal:
// la tarjeta del QR, el botón Iniciar y la tarjeta de resultado. Se pinta primero con el vidrio CSS; si `activo`, carga
// la librería en diferido (con html2canvas) y pone su lienzo WebGL detrás del contenido. Si algo falla, queda el CSS.
// La librería toma una sola captura de la página al crear el primer vidrio: refracta esa imagen fija.
import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * Decisión del 11 de octubre: en la pantalla principal la captura fija se ve mal (refracta «fantasmas» del contenido
 * que había al tomarla, y no el degradado animado). Mientras sea false, la app usa el vidrio CSS; /kit lo sigue
 * mostrando encendido para compararlo.
 */
export const LIQUIDO_EN_PRINCIPAL = false

interface Props {
  children: ReactNode
  /** Solo en la pantalla principal. En celulares siempre es vidrio CSS. */
  activo?: boolean
  radio?: number
  className?: string
  testId?: string
}

export function VidrioLiquido({ children, activo = false, radio = 24, className = '', testId }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [vivo, setVivo] = useState(false)
  useEffect(() => {
    if (!activo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelado = false
    let lienzo: HTMLCanvasElement | null = null
    void import('../vendor/liquid-glass-js/container.js')
      .then(({ Container }) => {
        const host = ref.current
        if (cancelado || !host) return
        const c = new Container({ borderRadius: radio, type: 'rounded', tintOpacity: 0.12 })
        if (!c.gl_refs || !c.canvas.getContext) return
        lienzo = c.canvas
        lienzo.style.boxShadow = 'none'
        lienzo.setAttribute('aria-hidden', 'true')
        host.prepend(lienzo)
        // El contenedor mide `element` para dimensionar el lienzo: se le da el nuestro.
        c.element = host
        c.updateSizeFromDOM()
        setVivo(true)
      })
      .catch(() => {})
    return () => {
      cancelado = true
      lienzo?.remove()
    }
  }, [activo, radio])
  // `glass-container` hace que la captura de html2canvas ignore este elemento (no se refracta a sí mismo).
  return (
    <div ref={ref} className={`vidrio-liquido glass glass-container ${vivo ? 'liquido' : ''} ${className}`} style={{ borderRadius: radio }} data-testid={testId} data-liquido={vivo ? 'si' : 'no'}>
      {children}
    </div>
  )
}
