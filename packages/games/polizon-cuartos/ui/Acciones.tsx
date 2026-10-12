// Barra de acciones de Polizón, la misma en las dos versiones y para todos los roles: seis botones redondos en el
// mismo orden y lugar (Usar, Reportar, Reunión, Eliminar, Sabotear, Ducto). Al tripulante, Eliminar, Sabotear y
// Ducto le salen siempre atenuados. Un botón disponible se ve igual sea cual sea, y la espera es un anillo tenue
// que se llena, sin números: de reojo, a un metro, no se distingue el celular de un polizón del de un tripulante.
import { t } from '@recreo/ui'
import { BellRing, Fan, Hand, Lightbulb, Megaphone, Skull, Zap, type LucideIcon } from 'lucide-react'

export interface Accion {
  disponible: boolean
  /** 0 a 1 mientras corre una espera (el anillo); null sin espera. */
  espera?: number | null
  expandido?: boolean
  onClick?: () => void
}

export interface AccionesProps {
  usar: Accion & { luces?: boolean }
  reportar: Accion
  reunion: Accion & { usada?: boolean }
  eliminar: Accion
  sabotear: Accion
  ducto: Accion & { expandido?: boolean }
  className?: string
}

const R = 34
const VUELTA = 2 * Math.PI * R

function Redondo({ icono: Icono, corto, largo, a, testId }: { icono: LucideIcon; corto: string; largo: string; a: Accion; testId: string }) {
  const espera = a.espera ?? null
  return (
    <button
      type="button"
      className="pzr-redondo"
      disabled={!a.disponible}
      aria-label={largo}
      {...(a.expandido !== undefined ? { 'aria-expanded': a.expandido } : {})}
      data-testid={testId}
      onClick={a.onClick}
    >
      <span className="pzr-redondo-circulo" aria-hidden="true">
        <Icono size={28} strokeWidth={1.75} />
        {espera !== null && (
          <svg className="pzr-redondo-anillo" viewBox="0 0 72 72">
            <circle cx="36" cy="36" r={R} strokeDasharray={VUELTA} strokeDashoffset={VUELTA * (1 - Math.min(1, Math.max(0, espera)))} />
          </svg>
        )}
      </span>
      <span className="pzr-redondo-texto" aria-hidden="true">
        {corto}
      </span>
    </button>
  )
}

/** Fracción de una espera que ya pasó (para el anillo), o null si no hay espera. */
export function fraccion(t0: number, listoEn: number | null, total: number): number | null {
  if (listoEn === null || t0 >= listoEn) return null
  return 1 - (listoEn - t0) / total
}

export function Acciones({ usar, reportar, reunion, eliminar, sabotear, ducto, className = '' }: AccionesProps) {
  return (
    <div className={`pz-acciones ${className}`} data-testid="pz-acciones" role="group" aria-label={t('polizon.acciones')}>
      {usar.luces ? (
        <Redondo icono={Lightbulb} corto={t('polizonRt.corto.luces')} largo={t('polizon.arreglarLuces')} a={usar} testId="pz-usar" />
      ) : (
        <Redondo icono={Hand} corto={t('polizonRt.usar')} largo={t('polizonRt.usar')} a={usar} testId="pz-usar" />
      )}
      <Redondo icono={Megaphone} corto={t('polizonRt.corto.reportar')} largo={t('polizon.reportar')} a={reportar} testId="pz-reportar" />
      <Redondo icono={BellRing} corto={t('polizonRt.corto.reunion')} largo={reunion.usada ? t('polizon.emergenciaUsada') : t('polizon.emergencia')} a={reunion} testId="pz-reunion" />
      <Redondo icono={Skull} corto={t('polizon.eliminar')} largo={t('polizon.eliminar')} a={eliminar} testId="pz-eliminar" />
      <Redondo icono={Zap} corto={t('polizon.sabotear')} largo={t('polizon.sabotear')} a={sabotear} testId="pz-sabotear-boton" />
      <Redondo icono={Fan} corto={t('polizonRt.ducto')} largo={t('polizonRt.ducto')} a={ducto} testId="pz-ducto" />
    </div>
  )
}
