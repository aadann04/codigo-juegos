// localStorage y sessionStorage pueden fallar (modo privado, almacenamiento bloqueado); nunca deben tumbar la app.

export function load(key: string, session = false): string | null {
  try {
    return (session ? sessionStorage : localStorage).getItem(key)
  } catch {
    return null
  }
}

export function save(key: string, value: string | null, session = false): void {
  try {
    const store = session ? sessionStorage : localStorage
    if (value === null) store.removeItem(key)
    else store.setItem(key, value)
  } catch {
    // Sin almacenamiento: la app sigue funcionando, solo sin la pista para reconocer el celular.
  }
}

/** Identificador público del dispositivo. No es credencial: el token vive en la cookie HttpOnly. */
export const PUBLIC_ID_KEY = 'recreo.publicId'
export const HOST_KEY = 'recreo.hostKey'
