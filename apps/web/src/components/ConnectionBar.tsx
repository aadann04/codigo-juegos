import { t } from '@recreo/ui'
import { useRoom } from '../net/room.ts'

/** Franja «Reconectando…». Mientras se ve, los controles quedan bloqueados (ver .locked en styles.css). */
export function ConnectionBar() {
  const status = useRoom((s) => s.status)
  const hasView = useRoom((s) => s.view !== null)
  if (status === 'online' || status === 'idle') return null
  return (
    <div className="conn-bar" role="status">
      {hasView ? t('conexion.reconectando') : t('conexion.sinConexion')}
    </div>
  )
}
