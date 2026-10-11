import { AVATARS } from '@recreo/engine'
import { avatarEmoji, playerColors, t } from '@recreo/ui'
import type { CSSProperties } from 'react'

/** Los animales, cada uno en su círculo de vidrio; el elegido lleva el aro del color del jugador. */
export function AvatarPicker({ value, onChange, color }: { value: string; onChange: (avatar: string) => void; color?: string }) {
  return (
    <fieldset>
      <legend>{t('entrada.avatar')}</legend>
      <div className="picker avatares" style={{ '--player': color ? playerColors[color] : undefined } as CSSProperties}>
        {AVATARS.map((a) => (
          <button type="button" key={a} className={`pick avatar-pick${a === value ? ' picked' : ''}`} aria-pressed={a === value} aria-label={a} onClick={() => onChange(a)}>
            <span>{avatarEmoji[a]}</span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}
