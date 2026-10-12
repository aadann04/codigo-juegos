// Fase 0 de punta a punta: entrada por la dirección, aprobación, sala, cambio de modo, «eco» y reconexión.
import { closeContexts, openConsole } from './helpers.ts'
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test'

async function openHost(browser: Browser): Promise<Page> {
  // La Mac: escritorio, en localhost, sin emular celular.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const host = await ctx.newPage()
  await host.goto('/host')
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  return host
}

async function openPhone(browser: Browser, contextOptions: object): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext(contextOptions)
  const page = await ctx.newPage()
  await page.goto('/play')
  return { ctx, page }
}

async function enter(page: Page, name: string) {
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByText('Esperando al anfitrión')).toBeVisible()
}

function card(host: Page, text: string) {
  return host.locator('.request', { hasText: text })
}

test.afterEach(closeContexts)

test('dos celulares entran, el anfitrión los acepta, cambia el modo y juegan «eco»', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const [ana, beto] = [`Ana ${tag}`, `Beto ${tag}`]
  const phoneOptions = info.project.use
  const host = await openHost(browser)
  const a = await openPhone(browser, phoneOptions)
  const b = await openPhone(browser, phoneOptions)

  await enter(a.page, ana)
  await enter(b.page, beto)

  await card(host, ana).getByRole('button', { name: 'Aceptar', exact: true }).click()
  await card(host, beto).getByRole('button', { name: 'Aceptar siempre' }).click()

  for (const p of [a.page, b.page]) {
    await expect(p.locator('.player-list')).toContainText(ana)
    await expect(p.locator('.player-list')).toContainText(beto)
  }

  // Cambio de modo: llega a los celulares en menos de 1 s.
  await host.getByRole('radio', { name: 'Cada celular' }).click()
  await expect(a.page.locator('.top-bar')).toContainText('Cada celular', { timeout: 1000 })
  await expect(b.page.locator('.top-bar')).toContainText('Cada celular', { timeout: 1000 })
  await expect(host.getByRole('radio', { name: 'Cada celular' })).toHaveAttribute('aria-checked', 'true')
  await host.keyboard.press('m')
  await expect(a.page.locator('.top-bar')).toContainText('Pantalla principal', { timeout: 1000 })

  // «eco»: cada celular ve solo su número.
  await host.getByRole('button', { name: 'Iniciar «eco»' }).click()
  const numberA = a.page.getByTestId('eco-numero')
  await expect(numberA).toBeVisible()
  const before = Number(await numberA.textContent())
  const up = a.page.getByRole('button', { name: 'Subir' })
  if (await up.isEnabled()) {
    await up.click()
    await expect(numberA).toHaveText(String(before + 1))
  } else {
    await a.page.getByRole('button', { name: 'Bajar' }).click()
    await expect(numberA).toHaveText(String(before - 1))
  }
  await expect(host.locator('.eco-public')).toContainText('Movimientos totales: 1')

  // Beto cierra la página (como cuando iOS mata la pestaña) y vuelve: mismo asiento, mismo número.
  const numberB = await b.page.getByTestId('eco-numero').textContent()
  await b.page.close()
  await openConsole(host)
  await expect(host.locator('.console')).toContainText('Desconectado')
  const back = await b.ctx.newPage()
  await back.goto('/play')
  await expect(back.getByTestId('eco-numero')).toHaveText(numberB!)

  await openConsole(host)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await expect(a.page.getByRole('button', { name: 'Listo' })).toBeVisible()
})

test('un celular que pierde su cookie vuelve a su perfil si la Mac lo autoriza', async ({ browser }, info) => {
  const name = `Caro ${info.project.name.slice(0, 3)}`
  const host = await openHost(browser)
  const c = await openPhone(browser, info.project.use)
  await enter(c.page, name)
  await card(host, name).getByRole('button', { name: 'Aceptar', exact: true }).click()
  await expect(c.page.locator('.player-list')).toContainText(name)

  // Como la app agregada a inicio en iOS: sin cookie, pero con la pista en localStorage.
  await c.ctx.clearCookies()
  await c.page.reload()
  await expect(c.page.getByText(`Le pedimos al celular de ${name} que lo autorice.`)).toBeVisible()
  await card(host, `Otro celular pide seguir como ${name}`).getByRole('button', { name: 'Sí, pasarle el asiento' }).click()
  await expect(c.page.locator('.player-list')).toContainText(name)
  await expect(host.locator('.console .device-list li', { hasText: name })).toHaveCount(1)
})

test('quien no tiene la pista ni la cookie ve la entrada', async ({ browser }, info) => {
  const c = await openPhone(browser, info.project.use)
  await expect(c.page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible()
})
