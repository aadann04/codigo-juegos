// Identidad de la Fase 0 de punta a punta: perfil, borrar mis datos, pasar asiento y borrar todo.
import { expect, test, type Browser, type Page } from '@playwright/test'

async function openHost(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const host = await ctx.newPage()
  await host.goto('/host')
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  return host
}

async function joinAccepted(browser: Browser, host: Page, opts: object, name: string) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  await page.goto('/play')
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await host.locator('.request', { hasText: name }).getByRole('button', { name: 'Aceptar', exact: true }).click()
  await expect(page.locator('.player-list')).toContainText(name)
  return { ctx, page }
}

const deviceRow = (host: Page, name: string) => host.locator('.console .device-list > li', { hasText: name })

test('perfil: cambiar nombre y avatar, y borrar mis datos', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, `Hugo ${tag}`)

  await a.page.getByRole('button', { name: 'Perfil' }).click()
  await a.page.getByLabel('Tu nombre').fill(`Hugolino ${tag}`)
  await a.page.getByRole('button', { name: 'ajolote' }).click()
  await a.page.getByRole('button', { name: 'Guardar' }).click()
  await expect(a.page.getByText('Listo, guardado')).toBeVisible()
  await expect(deviceRow(host, `Hugolino ${tag}`)).toContainText('🦎')

  await a.page.getByRole('button', { name: 'Borrar mis datos' }).click()
  await a.page.getByRole('button', { name: 'Sí, borrar mis datos' }).click()
  await expect(a.page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible()
  await expect(deviceRow(host, `Hugolino ${tag}`)).toHaveCount(0)
})

test('pasar asiento: un celular sin batería sigue en otro con su número', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const [ana, nuevo] = [`Iris ${tag}`, `Otro ${tag}`]
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, ana)
  await host.getByRole('button', { name: 'Iniciar «eco»' }).click()
  const number = await a.page.getByTestId('eco-numero').textContent()
  await a.ctx.close() // se quedó sin batería

  const n = await browser.newContext(info.project.use)
  const np = await n.newPage()
  await np.goto('/play')
  await np.getByLabel('Tu nombre').fill(nuevo)
  await np.getByRole('button', { name: 'Entrar' }).click()
  await expect(np.getByText('Esperando al anfitrión')).toBeVisible()

  const row = deviceRow(host, ana)
  await row.getByRole('button', { name: 'Pasar asiento' }).click()
  await row.getByRole('combobox').selectOption({ label: `${nuevo} (nuevo)` })
  await row.getByRole('button', { name: 'Pasar', exact: true }).click()

  await expect(np.getByTestId('eco-numero')).toHaveText(number!)
  await expect(host.locator('.request', { hasText: nuevo })).toHaveCount(0)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await expect(np.locator('.player-list')).toContainText(ana)
})

test('borrar todo desde la Mac regresa a todos a la entrada', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, `Juan ${tag}`)
  const code = await host.getByTestId('codigo-sala').textContent()

  await host.getByRole('button', { name: 'Borrar todos los datos' }).click()
  await host.getByRole('button', { name: 'Sí, borrar todo' }).click()

  await expect(a.page.getByRole('heading', { name: '¿Cómo te llamas?' })).toBeVisible()
  await expect(host.locator('.console .device-list > li')).toHaveCount(0)
  await expect(host.getByTestId('codigo-sala')).toHaveText(code!)
})
