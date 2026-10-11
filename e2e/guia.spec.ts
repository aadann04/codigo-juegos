// Kit visual: la guía en vivo (/kit) pasa axe, el fondo se anima solo en computadoras y se pausa en partida,
// y la celebración respeta «reducir movimiento». Con `pnpm capturas` (proyecto cap-pixel) guarda las capturas
// de referencia de docs/GUIA-VISUAL.md en docs/guia-visual/.
import { expect, test, type Page } from '@playwright/test'
import { closeContexts, isCaptureRun, shot } from './helpers.ts'

test.afterEach(closeContexts)

const DOCS = 'docs/guia-visual'
// Las pruebas heredan la emulación de celular del proyecto; la computadora se declara sin pantalla táctil.
const PC = { isMobile: false, hasTouch: false, deviceScaleFactor: 1 }
// Capturas de la guía: chicas, para el repositorio.
const IMG = { scale: 'css', type: 'jpeg', quality: 80 } as const

async function abrir(page: Page) {
  await page.goto('/kit')
  await expect(page.getByRole('heading', { name: /Guía visual/ })).toBeVisible()
}

test('la guía visual se ve en el celular y pasa axe', async ({ page }, info) => {
  await abrir(page)
  await shot(page, 'guia-celular', info)
  // En el celular el fondo no se anima: gasta batería.
  await expect(page.getByTestId('fondo')).not.toHaveClass(/animado/)
  if (info.project.name === 'cap-pixel') {
    await page.waitForTimeout(3600) // que termine el confeti
    await page.screenshot({ path: `${DOCS}/celular-guia.jpg`, fullPage: true, ...IMG })
  }
})

test('en la computadora el fondo se anima y se pausa durante la partida', async ({ browser }, info) => {
  const ctx = await browser.newContext({ ...PC, viewport: isCaptureRun(info) ? { width: 1920, height: 1080 } : { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await abrir(page)
  await shot(page, 'guia-principal', info)
  const fondo = page.getByTestId('fondo')
  await expect(fondo).toHaveClass(/animado/)
  const estado = () => page.locator('.k-estrellas.a').evaluate((el) => getComputedStyle(el).animationPlayState)
  expect(await estado()).toBe('running')
  await page.evaluate(() => (document.documentElement.dataset.partida = ''))
  expect(await estado()).toBe('paused')
  if (info.project.name === 'cap-pixel') {
    await page.evaluate(() => delete document.documentElement.dataset.partida)
    await page.getByRole('button', { name: 'Repetir' }).click()
    await page.waitForTimeout(900) // confeti a media caída
    await page.getByTestId('celebra-gana').scrollIntoViewIfNeeded()
    await page.screenshot({ path: `${DOCS}/principal-celebracion.jpg`, ...IMG })
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.waitForTimeout(3000)
    await page.screenshot({ path: `${DOCS}/principal-guia.jpg`, ...IMG })
  }
})

test('el confeti cae una vez y no aparece con «reducir movimiento»', async ({ browser }) => {
  const ctx = await browser.newContext({ ...PC, viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await abrir(page)
  await expect(page.locator('.k-confeti').first()).toBeAttached()
  await expect(page.locator('.k-confeti')).toHaveCount(0, { timeout: 5000 })

  const quieto = await browser.newContext({ ...PC, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const p2 = await quieto.newPage()
  await abrir(p2)
  await expect(p2.locator('.k-celebra')).toBeHidden()
  await expect(p2.getByTestId('fondo')).not.toHaveClass(/animado/)
})
