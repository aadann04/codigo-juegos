// Kit visual: la guía en vivo (/kit) pasa axe; el fondo es CSS en el celular y ShaderGradient en la pantalla principal,
// sin pedir nada fuera del servidor (la app funciona sin internet); se pausa en partida; la celebración respeta
// «reducir movimiento». Con `pnpm capturas` (proyecto cap-pixel) guarda las capturas de docs/GUIA-VISUAL.md.
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { closeContexts, isCaptureRun, shot } from './helpers.ts'

test.afterEach(closeContexts)

const DOCS = 'docs/guia-visual'
// Las pruebas heredan la emulación de celular del proyecto; la computadora se declara sin pantalla táctil.
const PC = { isMobile: false, hasTouch: false, deviceScaleFactor: 1 }
// Capturas de la guía: chicas, para el repositorio.
const IMG = { scale: 'css', type: 'jpeg', quality: 82 } as const

async function abrir(page: Page, ruta = '/kit') {
  await page.goto(ruta)
  if (ruta === '/kit') await expect(page.getByRole('heading', { name: 'Guía visual' })).toBeVisible()
}

/** Anota cada petición a un servidor que no sea este. */
function vigilarRed(ctx: BrowserContext): string[] {
  const externas: string[] = []
  ctx.on('request', (r) => {
    const u = new URL(r.url())
    if (u.protocol.startsWith('http') && u.hostname !== 'localhost' && u.hostname !== '127.0.0.1') externas.push(r.url())
  })
  return externas
}

test('la guía visual se ve en el celular y pasa axe', async ({ page }, info) => {
  await abrir(page)
  await shot(page, 'guia-celular', info)
  // En el celular el fondo es el degradado CSS, quieto.
  const fondo = page.getByTestId('fondo')
  await expect(fondo).toHaveAttribute('data-fondo', 'css')
  await expect(fondo).not.toHaveClass(/lento/)
  if (info.project.name === 'cap-pixel') {
    await page.waitForTimeout(2500)
    await page.screenshot({ path: `${DOCS}/celular-guia.jpg`, fullPage: true, ...IMG })
  }
})

test('en la pantalla principal el fondo es ShaderGradient, no pide nada a internet y se pausa en partida', async ({ browser }, info) => {
  const ctx = await browser.newContext({ ...PC, viewport: isCaptureRun(info) ? { width: 1920, height: 1080 } : { width: 1440, height: 900 } })
  const externas = vigilarRed(ctx)
  const page = await ctx.newPage()
  await abrir(page)
  await shot(page, 'guia-principal', info)
  const fondo = page.getByTestId('fondo')
  await expect(fondo).toHaveClass(/lento/)
  const estado = () => page.locator('.k-fondo-css').evaluate((el) => getComputedStyle(el).animationPlayState)
  expect(await estado()).toBe('running')
  await page.evaluate(() => (document.documentElement.dataset.partida = ''))
  expect(await estado()).toBe('paused')
  await page.evaluate(() => delete document.documentElement.dataset.partida)
  if (info.project.name === 'cap-pixel') {
    await page.waitForTimeout(2500)
    await page.screenshot({ path: `${DOCS}/principal-guia.jpg`, ...IMG })
  }

  const host = await ctx.newPage()
  await abrir(host, '/host')
  await expect(host.getByTestId('fondo')).toHaveAttribute('data-fondo', '3d')
  await expect(host.locator('.k-fondo-3d canvas')).toBeAttached({ timeout: 10_000 })
  await host.waitForTimeout(1500)
  expect(externas).toEqual([])
})

test('la celebración es discreta y no se mueve con «reducir movimiento»', async ({ browser }) => {
  const ctx = await browser.newContext({ ...PC, viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  await abrir(page)
  await expect(page.getByTestId('celebra-gana').locator('.k-chispa')).toHaveCount(9)
  await expect(page.locator('.k-confeti')).toHaveCount(0)

  const quieto = await browser.newContext({ ...PC, viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const p2 = await quieto.newPage()
  await abrir(p2)
  await expect(p2.getByTestId('celebra-gana').locator('.k-chispa').first()).toBeHidden()
  await expect(p2.getByTestId('fondo')).not.toHaveClass(/lento/)
  await abrir(p2, '/host')
  await expect(p2.getByTestId('fondo')).toHaveAttribute('data-fondo', 'css')
})
