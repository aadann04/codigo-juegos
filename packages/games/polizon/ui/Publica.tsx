// Polizón en la pantalla principal: la misma de Polizón por cuartos (barra de tareas, sabotajes y reuniones,
// nunca posiciones), con su propio título.
import { t } from '@recreo/ui'
import { PublicaPolizon } from '../../polizon-cuartos/ui/Publica.tsx'
import type { PublicUiProps } from '../../ui/types.ts'

export function Publica(props: PublicUiProps) {
  return <PublicaPolizon {...props} titulo={t('polizonRt.nombre')} />
}
