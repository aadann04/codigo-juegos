import { AVATARS } from '@recreo/engine'
import { avatarEmoji, t } from '@recreo/ui'

export function AvatarPicker({ value, onChange }: { value: string; onChange: (avatar: string) => void }) {
  return (
    <fieldset>
      <legend>{t('entrada.avatar')}</legend>
      <div className="picker">
        {AVATARS.map((a) => (
          <button type="button" key={a} className={`pick${a === value ? ' picked' : ''}`} aria-pressed={a === value} aria-label={a} onClick={() => onChange(a)}>
            {avatarEmoji[a]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
