// Botón de silencio: se recuerda en cada aparato. El ícono dice el estado actual.
import { t } from '@recreo/ui'
import { useSilencio } from '@recreo/ui/kit'
import { Volume2, VolumeX } from 'lucide-react'

export function SilencioBoton({ className = 'btn icon' }: { className?: string }) {
  const [silencio, setSilencio] = useSilencio()
  const label = t(silencio ? 'sonido.activar' : 'sonido.silenciar')
  return (
    <button className={className} aria-label={label} title={label} aria-pressed={silencio} data-testid="silencio" onClick={() => setSilencio(!silencio)}>
      {silencio ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
    </button>
  )
}
