// Cuando llega una salva nueva, el lienzo dispara: desde el barco del tirador (pantalla principal) o desde abajo
// (celular) hasta cada casilla, que se busca en la capa de juego. Al caer, la salpicadura o la explosión, con su
// sonido en la pantalla principal. Al abrir la página no se repite la última salva.
import { tocar } from '@recreo/ui/kit'
import { useEffect, useRef, type RefObject } from 'react'
import { nombreCasilla } from '../../../ui/tablero/Cuadricula.tsx'
import { other } from '../../rules.ts'
import type { NavalPublic } from '../../views.ts'
import type { Blanco, Control, Nivel } from './dibujo.ts'
import { caida } from './tiempos.ts'

export function useSalva(pub: NavalPublic | undefined, control: RefObject<Control | null>, nivel: Nivel, yo: number | null, activo: boolean): void {
  const volleys = pub?.volleys ?? 0
  const antes = useRef(volleys)
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => {
    const previo = antes.current
    antes.current = volleys
    if (!activo || !pub || volleys <= previo) return
    const tirador = (pub.winner ?? other(pub.turn)) as 0 | 1
    const blanco = other(tirador) as 0 | 1
    const flota = pub.fleets[blanco]
    const tiros = flota.incoming.filter((s) => s.volley === volleys)
    const hunde = (x: number, y: number) => flota.sunk.some((b) => (b.horizontal ? y === b.y && x >= b.x && x < b.x + b.size : x === b.x && y >= b.y && y < b.y + b.size))
    // El celular de quien disparó lo ve en el mar del rival; la pantalla principal (y quien mira), en las aguas del blanco.
    const tablero = yo === tirador ? '[data-testid="naval-mira"]' : `[data-testid="naval-aguas-${blanco}"]`
    const blancos: Blanco[] = []
    for (const s of tiros) {
      const r = document.querySelector(`${tablero} [data-casilla="${nombreCasilla(s)}"]`)?.getBoundingClientRect()
      if (r) blancos.push({ x: r.left + r.width / 2, y: r.top + r.height / 2, tam: r.width, acierto: s.hit, hunde: s.hit && hunde(s.x, s.y) })
    }
    if (blancos.length) control.current?.disparo(tirador, blancos)
    // Sonido (solo suena en la pantalla principal): el cañonazo ya; cada caída a su tiempo.
    tocar('canonazo')
    tiros.forEach((s, j) => relojes.current.push(setTimeout(() => tocar(s.hit ? 'explosion' : 'salpicadura'), caida(nivel, j))))
    if (tiros.some((s) => s.hit && hunde(s.x, s.y))) relojes.current.push(setTimeout(() => tocar('hundido'), caida(nivel, tiros.length - 1) + 450))
  }, [volleys, pub, activo, control, nivel, yo])
  useEffect(() => () => relojes.current.forEach(clearTimeout), [])
}
