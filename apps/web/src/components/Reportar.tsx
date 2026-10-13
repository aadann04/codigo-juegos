// «Reportar un problema»: una nota corta que se guarda con la hora, el juego, la fase y los últimos eventos de este dispositivo.
import { t } from '@recreo/ui'
import { Flag } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { reportProblem } from '../net/monitor.ts'

/** Botón con el texto completo, o solo el ícono de bandera para la barra de juego. */
export function ReportarBoton({ icon = false }: { icon?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      {icon ? (
        <button type="button" className="btn icon" aria-label={t('reporte.abrir')} title={t('reporte.abrir')} onClick={() => setOpen(true)}>
          <Flag aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className="btn ghost reportar-btn" onClick={() => setOpen(true)}>
          {t('reporte.abrir')}
        </button>
      )}
      {open && <ReportarDialogo onClose={() => setOpen(false)} />}
    </>
  )
}

function ReportarDialogo({ onClose }: { onClose: () => void }) {
  const [nota, setNota] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => ref.current?.focus(), [])
  const send = async () => {
    setState('sending')
    setState((await reportProblem(nota.trim())) ? 'sent' : 'failed')
  }
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reporte-titulo"
        onClick={(e) => e.stopPropagation()}
        // Esc cierra solo este diálogo; no llega a los atajos de la pantalla principal (A-21).
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.stopPropagation()
          onClose()
        }}
      >
        <h2 id="reporte-titulo">{t('reporte.titulo')}</h2>
        {state === 'sent' ? (
          <>
            <p>{t('reporte.gracias')}</p>
            <button className="btn primary" onClick={onClose}>
              {t('reporte.cerrar')}
            </button>
          </>
        ) : (
          <>
            <label className="field">
              <span>{t('reporte.queFallo')}</span>
              <textarea ref={ref} rows={4} maxLength={500} value={nota} onChange={(e) => setNota(e.target.value)} />
              <small className="muted">{t('reporte.ayuda')}</small>
            </label>
            {state === 'failed' && <p className="error">{t('reporte.fallo')}</p>}
            <div className="actions">
              <button className="btn primary" disabled={!nota.trim() || state === 'sending'} onClick={() => void send()}>
                {t('reporte.enviar')}
              </button>
              <button className="btn secondary" onClick={onClose}>
                {t('reporte.cancelar')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
