import { Fondo } from '@recreo/ui/kit'
import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { HostApp } from './host/HostApp.tsx'
import { installMonitor } from './net/monitor.ts'
import { PlayApp } from './play/PlayApp.tsx'
import '@recreo/ui/kit.css'
import './styles.css'

// Guía visual: muestra todas las piezas del kit. Se carga en diferido, así que no pesa en la carga inicial.
const GuiaVisual = lazy(() => import('./kit/GuiaVisual.tsx'))

/** En /host (la pantalla principal) el fondo es el degradado animado; en los celulares, el CSS. */
function FondoDeRuta() {
  return <Fondo principal={useLocation().pathname.startsWith('/host')} />
}

installMonitor()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <FondoDeRuta />
        <Routes>
          <Route path="/host" element={<HostApp />} />
          <Route path="/play" element={<PlayApp />} />
          <Route
            path="/kit"
            element={
              <Suspense fallback={null}>
                <GuiaVisual />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/play" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
