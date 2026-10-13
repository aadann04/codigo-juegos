// Pantalla de inicio de la computadora: QR grande, dirección corta, código de sala, quién va entrando y la pantalla
// para escoger juegos.
import type { ClientView } from '@recreo/engine'
import { t } from '@recreo/ui'
import { LIQUIDO_EN_PRINCIPAL, VidrioLiquido } from '@recreo/ui/kit'
import { Cable, Network, Wifi } from 'lucide-react'
import { useState } from 'react'
import { useRoom } from '../net/room.ts'
import { PlayerBadge } from '../components/PlayerBadge.tsx'
import { Catalogo } from './Catalogo.tsx'

/** Pantalla grande sin toque: ahí iría el vidrio líquido (apagado por ahora, ver LIQUIDO_EN_PRINCIPAL). */
const esPrincipal = () => LIQUIDO_EN_PRINCIPAL && typeof matchMedia === 'function' && !matchMedia('(pointer: coarse)').matches

export function Inicio({ view }: { view: ClientView }) {
  const host = view.host!
  const [error, setError] = useState<string | null>(null)
  const [principal] = useState(esPrincipal)
  const players = view.room.players
  return (
    <div className="inicio">
      <VidrioLiquido activo={principal} className="qr-card" testId="qr-card">
        <h1>{t('host.inicio.entra')}</h1>
        <div className="qr" dangerouslySetInnerHTML={{ __html: host.qrSvg }} />
        <p className="address num" data-testid="direccion">
          {view.room.url.replace(/^http:\/\//, '')}
        </p>
        {host.addresses.length === 0 && (
          <p className="aviso-red" role="alert" data-testid="sin-red">
            {t('host.inicio.sinRed')}
          </p>
        )}
        <Adaptadores host={host} onError={setError} />
        <p className="room-code-label">{t('host.inicio.codigo')}</p>
        <p className="room-code" data-testid="codigo-sala">
          {view.room.code}
        </p>
      </VidrioLiquido>

      <section className="inicio-sala" aria-labelledby="inicio-jugadores">
        <header className="inicio-sala-head">
          <h2 id="inicio-jugadores">{t('sala.jugadores')}</h2>
          <span className="muted num">{players.length > 0 ? t('sala.enLaSala', { n: players.length }) : t('catalogo.sinJugadores')}</span>
        </header>
        <ul className="player-grid">
          {players.map((p) => (
            <li key={p.deviceId}>
              <PlayerBadge name={p.name} avatar={p.avatar} color={p.color} online={p.online} size="lg" {...(p.ready ? { note: t('sala.estaListo') } : {})} />
            </li>
          ))}
        </ul>
        <Catalogo view={view} onError={setError} principal={principal} />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>
    </div>
  )
}

const ICONO_RED = { wifi: Wifi, cable: Cable, otra: Network } as const

/** Si la máquina tiene varias redes (Wi-Fi, cable, otra), un toque cambia la dirección del QR. */
function Adaptadores({ host, onError }: { host: NonNullable<ClientView['host']>; onError: (e: string | null) => void }) {
  const emit = useRoom((s) => s.emit)
  if (host.addresses.length < 2) return null
  return (
    <div className="adaptadores" role="group" aria-label={t('host.inicio.redes')}>
      {host.addresses.map((a) => {
        const Icono = ICONO_RED[a.kind]
        const activo = a.address === host.address
        return (
          <button
            key={a.address}
            type="button"
            className={activo ? 'adaptador activo' : 'adaptador'}
            aria-pressed={activo}
            data-testid="adaptador"
            onClick={async () => {
              if (activo) return
              const r = await emit('host:address', { address: a.address })
              onError(r.ok ? null : t(r.reason ?? 'error.desconocido'))
            }}
          >
            <Icono size={16} aria-hidden />
            <span className="adaptador-nombre">{a.adapter}</span>
            <span className="adaptador-ip num">{a.address}</span>
          </button>
        )
      })}
    </div>
  )
}
