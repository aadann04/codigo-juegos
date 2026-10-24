// Damas de punta a punta. Dos celulares juegan tocando la ficha
// y luego cada casilla donde cae (también en capturas encadenadas); el celular de las oscuras ve el tablero girado
// y la pantalla principal no. Y un celular chico contra el bot: todo cabe sin desplazarse.
import { expect, test, type Page } from '@playwright/test'
import { cabePrincipal, clearRoom, closeContexts, joinPhone, openConsole, openHost, playerName, setMode, shot, startGame } from './helpers.ts'

const estado = (p: Page) => p.getByTestId('damas-estado')
const tablero = (p: Page) => p.getByTestId('damas-tablero')

async function iniciar(host: Page) {
  await openConsole(host)
  // Como el botón de pruebas que reemplaza: el asiento que falte lo ocupa un bot.
  await host.getByRole('checkbox', { name: 'Completar con bots' }).check()
  await startGame(host, 'Damas')
}

/** Juega una jugada: toca la primera ficha que se puede mover y luego cada casilla donde cae hasta terminar. */
async function jugar(p: Page) {
  const antes = (await estado(p).textContent()) ?? ''
  await tablero(p).locator('[role="button"]').first().click()
  for (let i = 0; i < 12; i++) {
    const destino = tablero(p).locator('.casilla.destino').first()
    const cual = await destino.getAttribute('data-casilla', { timeout: 3000 })
    await destino.click()
    // Pasa el turno, o la cadena sigue y esa casilla deja de ser destino.
    await expect
      .poll(async () => (await estado(p).textContent()) !== antes || (await tablero(p).locator(`.casilla.destino[data-casilla="${cual}"]`).count()) === 0)
      .toBe(true)
    if ((await estado(p).textContent()) !== antes) break
  }
  await expect(estado(p)).not.toHaveText(antes)
}

test.afterEach(closeContexts)

test('2 celulares: el de las oscuras ve el tablero girado; juegan tocando ficha y destino', async ({ browser }, info) => {
  test.setTimeout(180_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Pantalla principal')
  const a = await joinPhone(browser, host, info.project.use, playerName('Dama', info))
  const b = await joinPhone(browser, host, info.project.use, playerName('Damb', info))
  await iniciar(host)
  await expect.poll(async () => `${await estado(a).textContent()} ${await estado(b).textContent()}`).toContain('¡Te toca!')
  // Mueven primero las oscuras: su celular ve el tablero girado; el de las claras y la pantalla principal, no.
  const [oscuras, claras] = (await estado(a).textContent())!.includes('¡Te toca!') ? [a, b] : [b, a]
  await expect(oscuras.getByText('Juegas con las oscuras')).toBeVisible()
  await expect(tablero(oscuras).locator('g[transform^="rotate(180"]')).toHaveCount(1)
  await expect(tablero(claras).locator('g[transform^="rotate(180"]')).toHaveCount(0)
  await expect(host.getByTestId('damas-tablero-principal').locator('g[transform^="rotate(180"]')).toHaveCount(0)
  // Al empezar, las oscuras pueden mover 4 fichas de su fila de adelante.
  await expect(tablero(oscuras).locator('[role="button"]')).toHaveCount(4)
  await shot(oscuras, 'damas-celular', info)

  for (let i = 0; i < 8; i++) {
    await jugar(oscuras)
    await jugar(claras)
  }
  await expect(host.getByTestId('damas-estado')).toContainText('Turno de')
  await shot(host, 'damas-host', info)
  // Criterio 4: la pantalla principal cabe en 1920 × 1080 y su letra no baja de 18 px (24 en el estado).
  await cabePrincipal(host, '.damas-public', '[data-testid="damas-estado"]')
  await shot(claras, 'damas-celular-claras', info)
  await clearRoom(host)
})

test('celular chico contra el bot: el tablero y el estado caben sin desplazarse', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 2')
  test.setTimeout(120_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Cada celular')
  const p = await joinPhone(browser, host, { ...info.project.use, viewport: { width: 375, height: 667 } }, playerName('Damc', info))
  await iniciar(host)
  await expect(estado(p)).toContainText('¡Te toca!', { timeout: 15_000 })
  await expect(async () => {
    const c = (await tablero(p).boundingBox())!
    expect(c.y).toBeGreaterThanOrEqual(0)
    expect(c.y + c.height).toBeLessThanOrEqual(667)
  }).toPass({ timeout: 3000 })
  expect(await p.evaluate(() => window.scrollY)).toBe(0)
  await jugar(p)
  // El bot contesta.
  await expect(estado(p)).toContainText('¡Te toca!', { timeout: 15_000 })
  await clearRoom(host)
})
