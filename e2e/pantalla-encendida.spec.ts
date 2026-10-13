// A-05: la pantalla de la Mac no se apaga a media partida. /host pide al navegador que la mantenga encendida
// (Screen Wake Lock) y lo vuelve a pedir al regresar a la pestaña, porque el navegador lo suelta al ocultarla.
import { expect, test } from '@playwright/test'
import { closeContexts, sinInternet } from './helpers.ts'

test.afterEach(closeContexts)

test('la pantalla principal pide mantener la pantalla encendida, y otra vez al regresar a la pestaña (A-05)', async ({ browser, baseURL }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const ctx = await browser.newContext({ isMobile: false, hasTouch: false, viewport: { width: 1280, height: 800 } })
  await sinInternet(ctx, baseURL!)
  // El navegador sin pantalla no concede el bloqueo de verdad: se cuenta cada vez que se pide.
  await ctx.addInitScript(() => {
    const w = window as unknown as { __pedidos: number }
    w.__pedidos = 0
    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: {
        request: async (tipo: string) => {
          if (tipo === 'screen') w.__pedidos++
          return { release: async () => {}, addEventListener: () => {} }
        },
      },
    })
  })
  const host = await ctx.newPage()
  await host.goto('/host')
  const pedidos = () => host.evaluate(() => (window as unknown as { __pedidos: number }).__pedidos)
  await expect.poll(pedidos).toBe(1)
  // Se oculta la pestaña (el navegador suelta el bloqueo) y se regresa.
  await host.evaluate(() => {
    const estado = (v: string) => Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v })
    estado('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    estado('visible')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(pedidos).toBe(2)
})
