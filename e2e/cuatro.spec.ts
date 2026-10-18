// Cuatro en línea de punta a punta: dos personas con revancha, y una persona contra el bot.
import { closeContexts, startGame, openConsole, shot } from './helpers.ts'
import { expect, test, type Browser, type Page } from '@playwright/test'

async function openHost(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const host = await ctx.newPage()
  await host.goto('/host')
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  return host
}

async function setMode(host: Page, label: 'Pantalla principal' | 'Cada celular') {
  const radio = host.getByRole('radio', { name: label })
  await radio.click()
  await expect(radio).toHaveAttribute('aria-checked', 'true')
}

async function joinReady(browser: Browser, host: Page, opts: object, name: string): Promise<Page> {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  await page.goto('/play')
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await host.locator('.request', { hasText: name }).getByRole('button', { name: 'Aceptar', exact: true }).click()
  await page.getByRole('button', { name: 'Listo', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Ya no estoy listo' })).toBeVisible()
  return page
}

const status = (p: Page) => p.getByTestId('c4-estado')

test.afterEach(closeContexts)

test('dos personas: partida completa y revancha', async ({ browser }, info) => {
  const tag = info.project.name.slice(0, 3)
  const [ana, beto] = [`Kiko ${tag}`, `Lola ${tag}`]
  const host = await openHost(browser)
  await setMode(host, 'Pantalla principal')
  const a = await joinReady(browser, host, info.project.use, ana)
  const b = await joinReady(browser, host, info.project.use, beto)

  await startGame(host, 'Cuatro en línea')
  await expect(status(a)).toHaveText('¡Te toca!')
  await expect(status(b)).toHaveText(`Turno de ${ana}`)
  // En Cuatro en línea siempre te toca o miras el tablero: no hace falta el aviso de «Nunca bloquear» (M-14).
  await expect(a.getByTestId('aviso-bloqueo')).toHaveCount(0)
  await expect(host.locator('.c4-board')).toBeVisible()

  // Kiko gana en vertical por la columna 1; Lola tira en la 2.
  for (let i = 0; i < 4; i++) {
    await a.getByRole('button', { name: 'Columna 1' }).click()
    if (i === 3) break
    await expect(status(b)).toHaveText('¡Te toca!')
    await b.getByRole('button', { name: 'Columna 2' }).click()
    await expect(status(a)).toHaveText('¡Te toca!')
  }
  await expect(status(a)).toHaveText('¡Ganaste!')
  await expect(status(b)).toHaveText(`Ganó ${ana}`)
  await expect(status(host)).toHaveText(`Ganó ${ana}`)
  await expect(host.locator('.c4-cell.c4-win')).toHaveCount(4)
  // Al terminar, la consola no se abre sola ni proyecta los dispositivos; solo sale una franja con Revancha y Volver a la sala (A-46).
  await expect(host.getByRole('heading', { name: 'Consola' })).toHaveCount(0)
  await expect(host.locator('.device-list')).toHaveCount(0)
  const fin = host.getByRole('group', { name: 'Partida' })
  await expect(fin.getByRole('button', { name: 'Revancha' })).toBeVisible()
  await expect(fin.getByRole('button', { name: 'Volver a la sala' })).toBeVisible()
  await shot(host, 'cuatro-host-gana', info)
  await shot(a, 'cuatro-celular-gana', info)

  await a.getByRole('button', { name: 'Revancha' }).click()
  await expect(a.getByRole('button', { name: 'Pediste revancha; esperando a los demás' })).toBeDisabled()
  await expect(host.locator('.c4-public')).toContainText('1 de 2 quieren revancha')
  await b.getByRole('button', { name: 'Revancha' }).click()
  // En la revancha empieza Lola.
  await expect(status(b)).toHaveText('¡Te toca!')
  await expect(status(a)).toHaveText(`Turno de ${beto}`)
  await expect(host.locator('.c4-cell.c4-p0, .c4-cell.c4-p1')).toHaveCount(0)

  await openConsole(host)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await expect(a.getByRole('button', { name: 'Listo', exact: true })).toBeVisible()
})

test('una persona contra el bot, tocando el tablero en modo Cada celular', async ({ browser }, info) => {
  const name = `Memo ${info.project.name.slice(0, 3)}`
  const host = await openHost(browser)
  await setMode(host, 'Cada celular')
  const a = await joinReady(browser, host, info.project.use, name)

  await host.getByRole('checkbox', { name: 'Completar con bots' }).check()
  await startGame(host, 'Cuatro en línea')
  await expect(status(a)).toHaveText('¡Te toca!')
  await expect(a.locator('.c4-players')).toContainText('Bot')

  await a.getByTestId('c4-col-3').click()
  // El bot responde solo.
  await expect(a.locator('.c4-cell.c4-p0, .c4-cell.c4-p1')).toHaveCount(2)
  await expect(status(a)).toHaveText('¡Te toca!')
  await shot(a, 'cuatro-celular', info)

  await openConsole(host)
  await host.getByRole('button', { name: 'Terminar partida' }).click()
  await setMode(host, 'Pantalla principal')
})
