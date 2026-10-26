// Identidad de la Fase 0 de punta a punta: perfil, borrar mis datos, pasar asiento y borrar todo.
import { closeContexts, openConsole, shot } from './helpers.ts'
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

test.afterEach(closeContexts)

test('perfil: cambiar nombre y avatar, y borrar mis datos', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, `Hugo ${tag}`)

  await a.page.getByRole('button', { name: 'Perfil' }).click()
  await shot(a.page, 'perfil', info)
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

async function claimSeat(browser: Browser, opts: object, name: string) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  await page.goto('/play')
  await page.getByRole('button', { name: 'Ya estaba jugando en otro celular' }).click()
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Pedir mi asiento' }).click()
  await expect(page.getByText(`Le pedimos al celular de ${name} que lo autorice.`)).toBeVisible()
  return { ctx, page }
}

test('pasar asiento: el celular original lo autoriza y el nuevo sigue con su número', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const ana = `Iris ${tag}`
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, ana)
  await host.getByRole('button', { name: 'Iniciar «eco»' }).click()
  const number = await a.page.getByTestId('eco-numero').textContent()

  const n = await claimSeat(browser, info.project.use, ana)
  // La Mac no puede autorizarlo mientras el celular de Iris está conectado.
  const hostCard = host.locator('.request', { hasText: `Otro celular pide seguir como ${ana}` })
  await expect(hostCard).toContainText(`Lo decide el celular de ${ana}`)
  await expect(hostCard.getByRole('button', { name: 'Sí, pasarle el asiento' })).toHaveCount(0)

  const pedido = a.page.getByRole('alertdialog', { name: 'Otro celular quiere seguir como tú' })
  await pedido.getByRole('button', { name: 'Pasarle mi asiento' }).click()

  await expect(n.page.getByTestId('eco-numero')).toHaveText(number!)
  await expect(a.page.getByText('Este celular ya no tiene lugar en la sala.')).toBeVisible()
  await expect(hostCard).toHaveCount(0)
  await openConsole(host)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await expect(n.page.locator('.player-list')).toContainText(ana)
})

test('pasar asiento: si el original se quedó sin batería, lo autoriza la Mac', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const ana = `Lalo ${tag}`
  const host = await openHost(browser)
  const a = await joinAccepted(browser, host, info.project.use, ana)
  await host.getByRole('button', { name: 'Iniciar «eco»' }).click()
  const number = await a.page.getByTestId('eco-numero').textContent()
  await a.ctx.close() // se quedó sin batería

  const n = await claimSeat(browser, info.project.use, ana)
  await host.locator('.request', { hasText: `Otro celular pide seguir como ${ana}` }).getByRole('button', { name: 'Sí, pasarle el asiento' }).click()
  await expect(n.page.getByTestId('eco-numero')).toHaveText(number!)
  await openConsole(host)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await expect(n.page.locator('.player-list')).toContainText(ana)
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

test('la consola ofrece «Cerrar Plato Offline» con confirmación, y sin carpeta de datos propia no ofrece borrarla', async ({ browser }) => {
  const host = await openHost(browser)
  await openConsole(host)
  // El servidor de las E2E corre con RECREO_DB (sin RECREO_DATOS): «Borrar los datos y cerrar» no sale.
  await expect(host.getByRole('button', { name: 'Borrar los datos y cerrar' })).toHaveCount(0)
  await host.getByRole('button', { name: 'Cerrar Plato Offline' }).click()
  await expect(host.getByText('Los celulares se desconectan')).toBeVisible()
  await expect(host.getByRole('button', { name: 'Sí, cerrar' })).toBeVisible()
  // Se cancela: cerrar de verdad apagaría el servidor de todas las pruebas (eso lo prueba tools/paquete/paquete.test.ts).
  await host.getByRole('button', { name: 'Cancelar' }).click()
  await expect(host.getByRole('button', { name: 'Cerrar Plato Offline' })).toBeVisible()
})
