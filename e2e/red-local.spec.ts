// Jugar con el router portátil, sin internet: ni la pantalla principal ni los celulares piden nada fuera del servidor.
// Todos los contextos que abren los ayudantes cortan y anotan cualquier petición a otra dirección, y `closeContexts()`
// hace fallar la prueba si hubo alguna. Esta prueba pasa por la entrada, la sala y cada juego del catálogo, con la
// pantalla principal en una computadora (fondo con ShaderGradient) y un celular.
import { expect, test } from '@playwright/test'
import { clearRoom, closeContexts, esDelServidor, joinPhone, openConsole, openGame, openHost, playerName, setMode, sinInternet } from './helpers.ts'

test.afterEach(closeContexts)

const JUEGOS = ['Cuatro en línea', 'Impostor', 'Polizón por cuartos', 'Polizón']

test('esDelServidor solo acepta el propio servidor', () => {
  const base = 'http://localhost:8091'
  expect(esDelServidor('http://localhost:8091/assets/a.js', base)).toBe(true)
  expect(esDelServidor('ws://localhost:8091/socket.io/?EIO=4', base)).toBe(true)
  expect(esDelServidor('data:image/png;base64,AAAA', base)).toBe(true)
  expect(esDelServidor('https://fonts.googleapis.com/css2?family=Inter', base)).toBe(false)
  expect(esDelServidor('http://192.168.1.50:8080/play', base)).toBe(false)
})

test('ningún pedido sale del servidor en la sala ni en los juegos', async ({ browser }, info) => {
  test.setTimeout(120_000)
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const horizontal = { ...info.project.use, viewport: { width: 844, height: 390 } }
  const phone = await joinPhone(browser, host, horizontal, playerName('Red', info))

  for (const juego of JUEGOS) {
    const card = await openGame(host, juego)
    const bots = card.getByLabel('Completar con bots').or(host.getByLabel('Completar con bots'))
    if (!(await bots.first().isChecked())) await bots.first().check()
    await card.getByRole('button', { name: `Iniciar ${juego}` }).click()
    // El celular carga la interfaz del juego (en diferido) y la barra con su ícono.
    await expect(phone.locator('.game-bar')).toBeVisible({ timeout: 15_000 })
    await phone.waitForTimeout(1500)
    await openConsole(host)
    await host.getByRole('button', { name: 'Terminar partida' }).click()
    await expect(phone.locator('.game-bar')).toHaveCount(0, { timeout: 10_000 })
  }

  // La guía visual también, en otra pestaña de la computadora.
  const kit = await host.context().newPage()
  await kit.goto('/kit')
  await expect(kit.getByRole('heading', { name: 'Guía visual' })).toBeVisible()
  await kit.waitForTimeout(1500)

  // Un contexto propio también queda vigilado.
  const extra = await browser.newContext()
  await sinInternet(extra, 'http://localhost:8091')
  const p = await extra.newPage()
  await p.goto('http://localhost:8091/play')
  await expect(p.getByLabel('Tu nombre')).toBeVisible()
  await clearRoom(host)
})
