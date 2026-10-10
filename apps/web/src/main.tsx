import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { HostApp } from './host/HostApp.tsx'
import { installMonitor } from './net/monitor.ts'
import { PlayApp } from './play/PlayApp.tsx'
import './styles.css'

installMonitor()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route path="/host" element={<HostApp />} />
          <Route path="/play" element={<PlayApp />} />
          <Route path="*" element={<Navigate to="/play" replace />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
