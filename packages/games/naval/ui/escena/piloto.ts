// Interruptor del piloto gráfico de Batalla naval (estilo nuevo). Hasta que se apruebe la dirección, el estilo nuevo
// solo se ve en el navegador que lo pide: `?piloto=naval` lo prende y `?piloto=no` lo apaga (se recuerda en ese
// navegador). Sin él, el juego se ve como antes y las E2E no cambian.
import { createContext, useContext } from 'react'

const CLAVE = 'recreo.piloto.naval'

export function pilotoActivo(): boolean {
  try {
    const pide = new URLSearchParams(location.search).get('piloto')
    if (pide === 'naval') localStorage.setItem(CLAVE, '1')
    if (pide === 'no') localStorage.removeItem(CLAVE)
    return localStorage.getItem(CLAVE) === '1'
  } catch {
    return false
  }
}

/** Si el tablero va con el estilo nuevo. Lo ponen el celular y la pantalla principal; lo lee `Mar`. */
export const Piloto = createContext(false)
export const usePiloto = () => useContext(Piloto)
