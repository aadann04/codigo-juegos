// Cortes de conexión desde el celular: la prueba corta y regresa el WebSocket a voluntad (y la confirmación de una
// jugada se puede perder), como un celular con mala señal o que se bloquea.
import { expect, test, type Page } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, openGame, openHost, playerName, setMode } from './helpers.ts'

/** Pone al celular detrás de un corte controlado: `mudo` pierde lo que manda el servidor; `cortar` tira la conexión. */
async function conCortes(p: Page) {
  const red = { mudo: false, cortar: false }
  const abiertos: { close: () => Promise<void> }[] = []
  await p.routeWebSocket(/socket\.io/, (ws) => {
    if (red.cortar) return void ws.close()
    const servidor = ws.connectToServer()
    servidor.onMessage((m) => {
      if (!red.mudo) ws.send(m)
    })
    abiertos.push(ws)
  })
  await p.route('**/socket.io/**', (r) => (red.cortar ? r.abort() : r.continue()))
  await p.reload()
  return {
    red,
    async cortar() {
      red.cortar = true
      for (const w of abiertos.splice(0)) await w.close().catch(() => {})
    },
    regresar() {
      red.mudo = false
      red.cortar = false
    },
  }
}

test.afterEach(closeContexts)

test('durante «Reconectando…» lo fijo en la pantalla se queda en su lugar (A-19)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const host = await openHost(browser, info)
  // Pantalla baja: la sala es más alta que la pantalla, así que el contenedor termina más abajo que ella.
  const p = await joinPhone(browser, host, { ...info.project.use, viewport: { width: 375, height: 420 } }, playerName('Fijo', info))
  const corte = await conCortes(p)
  const barra = p.locator('.bottom-bar')
  await expect(barra).toBeVisible()
  const alto = p.viewportSize()!.height
  const fondo = async () => {
    const b = (await barra.boundingBox())!
    return Math.round(b.y + b.height)
  }
  // La animación de entrada mueve todo unos píxeles: se mide cuando la barra deja de moverse.
  let antes = -1
  await expect
    .poll(async () => {
      const ahora = await fondo()
      const quieta = ahora === antes
      antes = ahora
      return quieta
    }, { intervals: [300] })
    .toBe(true)
  expect(antes).toBeGreaterThanOrEqual(alto - 40)
  await corte.cortar()
  await expect(p.locator('.conn-bar')).toBeVisible()
  await p.waitForTimeout(300)
  // La barra fija de abajo sigue abajo (con un filtro en el contenedor, se iba a donde terminara el contenido).
  expect(await fondo()).toBe(antes)
  corte.regresar()
  await expect(p.locator('.conn-bar')).toHaveCount(0, { timeout: 10_000 })
  await clearRoom(host)
})
