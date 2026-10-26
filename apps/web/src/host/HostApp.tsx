// /host: la Mac. En la propia Mac no pide nada; desde otro dispositivo pide la clave de anfitrión.
import { t } from '@recreo/ui'
import { configurarSonido, tocar, usePartida } from '@recreo/ui/kit'
import { PanelRightOpen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Reacciones } from '../components/Chat.tsx'
import { ConnectionBar } from '../components/ConnectionBar.tsx'
import { SilencioBoton } from '../components/Silencio.tsx'
import { getGameUi } from '../games.tsx'
import { useRoom } from '../net/room.ts'
import { HOST_KEY, load, save } from '../net/storage.ts'
import { Consola } from './Consola.tsx'
import { Inicio } from './Inicio.tsx'
import { Solicitudes } from './Solicitudes.tsx'

export function HostApp() {
  const connect = useRoom((s) => s.connect)
  const disconnect = useRoom((s) => s.disconnect)
  const emit = useRoom((s) => s.emit)
  const view = useRoom((s) => s.view)
  const connectError = useRoom((s) => s.connectError)
  const [consoleOpen, setConsoleOpen] = useState(true)
  const [keyInput, setKeyInput] = useState('')
  // Tras «Cerrar Plato Offline» (o «Borrar los datos y cerrar») la pestaña ya no tiene servidor: se queda este aviso.
  const [cerrado, setCerrado] = useState<'cerrado' | 'borrado' | null>(null)
  const hayPartida = !!view?.match
  const enJuego = hayPartida && view.match!.result == null
  usePartida(enJuego)
  // La consola se pliega al empezar cada partida y se abre al volver a la sala. Al terminar no se abre sola, porque
  // proyectaría los dispositivos: sale solo la franja de Revancha y Volver a la sala (A-46). Esc o el botón la abren a mano.
  useEffect(() => setConsoleOpen(!hayPartida), [hayPartida])
  useEffect(() => {
    if (enJuego) setConsoleOpen(false)
  }, [enJuego])
  useEffect(() => configurarSonido('principal'), [])
  // La pantalla de la computadora no se apaga mientras /host está abierto (A-05). El navegador suelta el
  // bloqueo cuando la pestaña se oculta; al regresar se pide otra vez. En http://localhost sí está disponible.
  useEffect(() => {
    let bloqueo: WakeLockSentinel | null = null
    const pedir = () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return
      navigator.wakeLock
        .request('screen')
        .then((b) => (bloqueo = b))
        .catch(() => {})
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => {
      document.removeEventListener('visibilitychange', pedir)
      void bloqueo?.release().catch(() => {})
    }
  }, [])
  // Victoria: cuando una partida termina con resultado, en todos los juegos.
  const conResultado = view?.match?.result != null
  const habiaResultado = useRef(conResultado)
  useEffect(() => {
    if (conResultado && !habiaResultado.current) tocar('victoria')
    habiaResultado.current = conResultado
  }, [conResultado])

  useEffect(() => {
    connect('host', load(HOST_KEY, true) ?? undefined)
    return () => disconnect()
  }, [])

  // Atajos: M cambia de modo, Esc abre o cierra la consola. Nunca mientras se escribe (por ejemplo, en
  // «Reportar un problema»), ni Esc con un diálogo abierto: ese Esc es del diálogo (A-21).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLElement && el.isContentEditable)) return
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      const v = useRoom.getState().view
      if (!v) return
      if (e.key === 'm' || e.key === 'M') void emit('host:mode', { mode: v.room.mode === 'mac' ? 'phones' : 'mac' })
      if (e.key === 'Escape') setConsoleOpen((o) => !o)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [emit])

  if (cerrado) {
    return (
      <main className="screen center" data-testid="cerrado">
        <h1>{t('host.cerradoTitulo')}</h1>
        <p>{t(cerrado === 'borrado' ? 'host.cerradoBorrado' : 'host.cerradoTexto')}</p>
      </main>
    )
  }

  const needsKey = !view && (connectError === 'error.claveAnfitrion' || connectError === 'error.demasiadosIntentos')
  if (needsKey) {
    return (
      <form
        className="screen center"
        onSubmit={(e) => {
          e.preventDefault()
          save(HOST_KEY, keyInput, true)
          connect('host', keyInput)
        }}
      >
        <h1>{t('host.claveTitulo')}</h1>
        <p>{t('host.claveTexto')}</p>
        <input className="key-input" value={keyInput} onChange={(e) => setKeyInput(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" />
        {connectError && <p className="error">{t(connectError)}</p>}
        <button className="btn primary" type="submit" disabled={keyInput.length < 8}>
          {t('host.claveEntrar')}
        </button>
      </form>
    )
  }

  if (!view?.host) {
    return (
      <>
        <ConnectionBar />
        <div className="screen center muted">…</div>
      </>
    )
  }

  const Ui = view.match ? getGameUi(view.match.gameId) : undefined
  // Modo Pantalla principal: la partida ocupa la pantalla. Modo Cada celular: consola y vista de espectador.
  const main = Ui && view.match ? <Ui.Publica view={view} /> : <Inicio view={view} />

  return (
    <div className={`host-layout mode-${view.room.mode}${consoleOpen ? ' with-console' : ''}`}>
      <ConnectionBar />
      <main key={view.room.mode} className="host-main mode-fade">
        {view.room.mode === 'phones' && view.match && <p className="muted">{t('host.publica')}</p>}
        {main}
      </main>
      <Reacciones view={view} big />
      {view.match && <SilencioBoton className={`btn icon silencio-principal${consoleOpen ? ' con-consola' : ''}`} />}
      {view.match?.result != null && !consoleOpen && (
        <div className="fin-partida glass" role="group" aria-label={t('host.partida')}>
          <button className="btn primary" onClick={() => void emit('host:rematch')}>
            {t('partida.revancha')}
          </button>
          <button className="btn secondary" onClick={() => void emit('host:endMatch')}>
            {t('partida.volverSala')}
          </button>
        </div>
      )}
      {consoleOpen ? (
        <Consola
          view={view}
          onClose={() => setConsoleOpen(false)}
          onCerrado={(borrado) => {
            disconnect()
            setCerrado(borrado ? 'borrado' : 'cerrado')
          }}
        />
      ) : (
        <button className="btn icon console-abrir" aria-label={t('host.abrirConsola')} title={t('host.abrirConsola')} onClick={() => setConsoleOpen(true)}>
          <PanelRightOpen aria-hidden="true" />
        </button>
      )}
      <Solicitudes pending={view.host.pending} />
    </div>
  )
}
