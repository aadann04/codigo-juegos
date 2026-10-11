// «Reportar un problema»: una nota corta que se guarda con la hora, el juego, la fase y los últimos eventos de este dispositivo.
import { t } from '@recreo/ui'
import { useEffect, useRef, useState } from 'react'
import { reportProblem } from '../net/monitor.ts'

/** Botón con el texto completo, o corto («Reportar») para la barra de juego. */
export function ReportarBoton({ short = false }: { short?: boolean }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="btn ghost reportar-btn" aria-label={t('reporte.abrir')} onClick={() => setOpen(true)}>
        {t(short ? 'reporte.corto' : 'reporte.abrir')}
      </button>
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
      <div className="sheet glass" role="dialog" aria-modal="true" aria-labelledby="reporte-titulo" onClick={(e) => e.stopPropagation()}>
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
