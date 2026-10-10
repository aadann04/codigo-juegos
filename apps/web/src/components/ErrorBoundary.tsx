// Si una pantalla truena, se reporta al monitor y se ofrece volver a cargar en vez de dejar la página en blanco.
import { t } from '@recreo/ui'
import { Component, type ReactNode } from 'react'
import { reportError } from '../net/monitor.ts'

interface Props {
  children: ReactNode
}

export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  override componentDidCatch(error: unknown, info: { componentStack?: string | null }): void {
    reportError('react', error, info.componentStack ?? undefined)
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children
    return (
      <div className="screen center" role="alert">
        <h1>{t('falla.titulo')}</h1>
        <p className="muted">{t('falla.texto')}</p>
        <button className="btn primary" onClick={() => location.reload()}>
          {t('falla.recargar')}
        </button>
      </div>
    )
  }
}
