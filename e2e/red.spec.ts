// A-27: si la computadora no tiene dirección de red local (red con IP pública o 100.64/10), el QR dice «localhost»
// y nadie puede entrar: /host lo dice claro. Se adapta a la red de la máquina donde corre la prueba.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { clearRoom, closeContexts, openHost, playerName } from './helpers.ts'

test.afterEach(closeContexts)

test('sin dirección de red local, /host avisa que esta red no sirve; con dirección, no (A-27)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const host = await openHost(browser, info)
  const direccion = (await host.getByTestId('direccion').textContent()) ?? ''
  const aviso = host.getByTestId('sin-red')
  if (direccion.startsWith('localhost')) {
    await expect(aviso).toBeVisible()
    await expect(aviso).toContainText('Esta red no sirve para jugar')
  } else {
    await expect(aviso).toHaveCount(0)
  }
})

/** Un celular que abre esta dirección (como al escanear el QR o escribirla) y entra. */
async function entraPor(browser: Browser, host: Page, info: TestInfo, base: string, nombre: string) {
  const ctx = await browser.newContext({ ...info.project.use, baseURL: base })
  const p = await ctx.newPage()
  await p.goto('/play')
  await p.getByLabel('Tu nombre').fill(nombre)
  await p.getByRole('button', { name: 'Entrar' }).click()
  await host.locator('.request', { hasText: nombre }).getByRole('button', { name: 'Aceptar', exact: true }).click()
  await expect(p.getByRole('button', { name: 'Listo', exact: true })).toBeVisible()
  await ctx.close()
}

test('se entra por la dirección del QR y por la IP de la máquina, con la revisión de Origin y Host (A-38)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const host = await openHost(browser, info)
  const puerto = new URL(String(info.project.use.baseURL)).port
  // La dirección que muestra la pantalla principal debajo del QR (en la nube no hay red local: es localhost).
  const direccion = (await host.getByTestId('direccion').textContent())!.trim()
  await entraPor(browser, host, info, `http://${direccion.replace(/\/play$/, '')}`, playerName('Qr', info))
  // Escrita a mano, por IP.
  await entraPor(browser, host, info, `http://127.0.0.1:${puerto}`, playerName('Ip', info))
  await clearRoom(host)
})
