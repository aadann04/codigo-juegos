// /play: el celular. Entrada → espera de aprobación → sala → juego.
import { getGameUi } from '../games.tsx'
import { t } from '@recreo/ui'
import { configurarSonido, usePartida } from '@recreo/ui/kit'
import { useEffect, useState } from 'react'
import { Reacciones } from '../components/Chat.tsx'
import { ConnectionBar } from '../components/ConnectionBar.tsx'
import { GameFrame } from '../components/GameFrame.tsx'
import { useRoom } from '../net/room.ts'
import { load, PUBLIC_ID_KEY, save } from '../net/storage.ts'
import { Entrada } from './Entrada.tsx'
import { Bloqueo, Espera, PedidoAsiento, Rechazo } from './Estados.tsx'
import { Sala } from './Sala.tsx'

type Phase = 'checking' | 'entrada' | 'connected'

export function PlayApp() {
  useEffect(() => configurarSonido('celular'), [])
  const [phase, setPhase] = useState<Phase>('checking')
  const [claimsName, setClaimsName] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const connect = useRoom((s) => s.connect)
  const disconnect = useRoom((s) => s.disconnect)
  const view = useRoom((s) => s.view)
  const status = useRoom((s) => s.status)
  usePartida(!!view?.match && view.match.result == null)

  // Al abrir: ¿la cookie ya me identifica? Si no, ¿tengo la pista pública de un celular conocido?
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const me = await fetch('/api/me')
        if (me.ok) return !cancelled && start()
        const hint = load(PUBLIC_ID_KEY)
        if (hint) {
          const res = await fetch('/api/relink', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ publicId: hint }),
          })
          if (res.ok) {
            const body = (await res.json()) as { claimsName?: string }
            if (cancelled) return
            setClaimsName(body.claimsName ?? null)
            return start()
          }
          save(PUBLIC_ID_KEY, null)
        }
        if (!cancelled) setPhase('entrada')
      } catch {
        if (!cancelled) setPhase('entrada')
      }
    })()
    return () => {
      cancelled = true
      disconnect()
    }
  }, [])

  function start() {
    setPhase('connected')
    connect('player')
  }

  // Guardar la pista pública; si el servidor ya no conoce este celular, volver a la entrada.
  useEffect(() => {
    if (phase !== 'connected' || !view) return
    if (view.me) {
      save(PUBLIC_ID_KEY, view.me.publicId)
      if (view.me.status === 'accepted') setClaimsName(null)
    } else if (status === 'online') {
      // Borró sus datos, le pasó su asiento a otro celular o le rechazaron la solicitud.
      save(PUBLIC_ID_KEY, null)
      setClaimsName(null)
      setNotice('entrada.fuera')
      disconnect()
      useRoom.setState({ view: null })
      setPhase('entrada')
    }
  }, [view, phase, status])

  if (phase === 'checking') return <div className="screen center muted">…</div>
  if (phase === 'entrada') {
    return (
      <Entrada
        notice={notice}
        onJoined={(publicId, claimed) => {
          save(PUBLIC_ID_KEY, publicId)
          setClaimsName(claimed ?? null)
          setNotice(null)
          start()
        }}
      />
    )
  }
  if (!view) {
    return (
      <>
        <ConnectionBar />
        <div className="screen center muted">{t('conexion.reconectando')}</div>
      </>
    )
  }

  const locked = status !== 'online'
  let body: React.ReactNode
  const me = view.me
  if (!me) body = null
  else if (me.status === 'blocked') body = <Bloqueo />
  else if (me.status === 'rejected') body = <Rechazo />
  else if (me.status === 'pending' || !me.seated) body = <Espera claimsName={claimsName} code={view.room.code} />
  else if (view.match) {
    const Ui = getGameUi(view.match.gameId)
    body = Ui ? (
      <GameFrame view={view}>
        <Ui.Celular view={view} />
      </GameFrame>
    ) : null
  } else body = <Sala view={view} />

  return (
    <>
      <ConnectionBar />
      <div key={view.room.mode} className={`mode-fade${locked ? ' locked' : ''}`} aria-busy={locked}>
        {body}
      </div>
      {me?.seated && <Reacciones view={view} />}
      {me?.status === 'accepted' && me.claims[0] && <PedidoAsiento claim={me.claims[0]} />}
    </>
  )
}
