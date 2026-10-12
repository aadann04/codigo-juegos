// Sonidos (Web Audio, sin archivos): lo de todos suena solo en la pantalla principal y lo propio solo en el celular;
// nada suena antes del primer toque; el silencio de la barra se recuerda. Las páginas anotan en
// window.__platoSonidos lo que sonó.
import { expect, test, type Page } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, openHost, playerName, setMode, sinInternet, startGame } from './helpers.ts'

test.afterEach(closeContexts)

const sonados = (p: Page) => p.evaluate(() => (window as unknown as { __platoSonidos?: string[] }).__platoSonidos ?? [])
const status = (p: Page) => p.getByTestId('c4-estado')

test('cada sonido en su lugar, nada antes del primer toque y silencio que se recuerda', async ({ browser }, info) => {
  test.setTimeout(90_000)
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const [ana, beto] = [playerName('Son', info), playerName('Ido', info)]
  const a = await joinPhone(browser, host, info.project.use, ana)
  const b = await joinPhone(browser, host, info.project.use, beto)
  // Otra pantalla principal que nadie ha tocado: no debe sonar nada.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await sinInternet(ctx, 'http://localhost:8091')
  const quieta = await ctx.newPage()
  await quieta.goto('/host')
  await expect(quieta.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)

  await startGame(host, 'Cuatro en línea')
  await expect(status(a)).toHaveText('¡Te toca!')
  // Beto se silencia desde la barra del juego.
  await b.getByTestId('silencio').click()
  await expect(b.getByTestId('silencio')).toHaveAttribute('aria-pressed', 'true')
  for (let i = 0; i < 4; i++) {
    await a.getByRole('button', { name: 'Columna 1' }).click()
    if (i === 3) break
    await expect(status(b)).toHaveText('¡Te toca!')
    await b.getByRole('button', { name: 'Columna 2' }).click()
    await expect(status(a)).toHaveText('¡Te toca!')
  }
  await expect(status(host)).toHaveText(`Ganó ${ana}`)

  // Ana oyó su turno; la victoria suena solo en la pantalla principal que ya se tocó.
  await expect.poll(() => sonados(a)).toContain('turno')
  await expect.poll(() => sonados(host)).toContain('victoria')
  expect(await sonados(a)).not.toContain('victoria')
  expect(await sonados(host)).not.toContain('turno')
  expect(await sonados(b)).toEqual([])
  expect(await sonados(quieta)).toEqual([])

  // El silencio sigue después de recargar.
  await b.reload()
  await expect(b.getByTestId('silencio')).toHaveAttribute('aria-pressed', 'true')
  await b.getByTestId('silencio').click()
  await expect(b.getByTestId('silencio')).toHaveAttribute('aria-pressed', 'false')
  await clearRoom(host)
})
