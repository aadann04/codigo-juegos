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

test('una jugada que entra justo antes de un corte no deja «Sin conexión» ni los controles bloqueados (A-33)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  test.setTimeout(90_000)
  const host = await openHost(browser, info)
  await setMode(host, 'Cada celular')
  const p = await joinPhone(browser, host, info.project.use, playerName('Corte', info))
  const corte = await conCortes(p)
  await expect(p.getByRole('button', { name: 'Ya no estoy listo' })).toBeVisible()
  const card = await openGame(host, 'Cuatro en línea')
  await host.getByLabel('Completar con bots').check()
  await card.getByRole('button', { name: 'Iniciar Cuatro en línea' }).click()
  await expect(p.getByTestId('c4-estado')).toHaveText('¡Te toca!', { timeout: 15_000 })
  // Tira y se pierde la confirmación; luego se corta la conexión y regresa.
  corte.red.mudo = true
  await p.getByTestId('c4-col-3').click()
  await p.waitForTimeout(300)
  await corte.cortar()
  await expect(p.locator('.conn-bar')).toBeVisible()
  await p.waitForTimeout(1000)
  corte.regresar()
  await expect(p.locator('.conn-bar')).toHaveCount(0, { timeout: 10_000 })
  // Su ficha y la del bot ya están, le toca otra vez: sin error y con las columnas libres en el acto.
  await expect(p.getByTestId('c4-estado')).toHaveText('¡Te toca!')
  await expect(p.locator('.c4-cell.c4-p0, .c4-cell.c4-p1')).toHaveCount(2)
  // (En «Cada celular», una columna jugable es un botón; mientras el celular espera, no.)
  await expect(p.locator('button[data-testid="c4-col-2"]')).toBeVisible({ timeout: 1500 })
  // Pasa el tiempo de espera de la confirmación (5 s): no aparece «Sin conexión».
  await p.waitForTimeout(5500)
  await expect(p.locator('.c4-phone .error')).toHaveCount(0)
  await clearRoom(host)
})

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
