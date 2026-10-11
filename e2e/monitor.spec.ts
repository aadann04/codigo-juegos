// Monitor de pruebas de punta a punta: aviso en la entrada, errores reales del navegador,
// «Reportar un problema» y la descarga del reporte desde la consola.
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { closeContexts, joinPhone, openHost, playerName, shot } from './helpers.ts'

test.afterEach(closeContexts)

test('un error del celular y un reporte manual llegan al reporte que descarga el anfitrión', async ({ browser }, info) => {
  const name = playerName('Nora', info)
  const host = await openHost(browser, info)
  await expect(host.getByTestId('version')).toHaveText(/^Plato Offline 0\.1\.\d+$/)
  await expect(host.getByTestId('monitor-estado')).toContainText('Sesión sesion-')

  const ctx = await browser.newContext(info.project.use)
  const probe = await ctx.newPage()
  await probe.goto('/play')
  await expect(probe.getByText('Esta versión de prueba registra errores')).toBeVisible()
  await shot(probe, 'entrada', info)
  await ctx.close()

  const phone = await joinPhone(browser, host, info.project.use, name, false)
  const marker = `falla e2e ${info.project.name} ${Date.now()}`
  await phone.evaluate((m) => {
    setTimeout(() => {
      throw new Error(m)
    })
    void Promise.reject(new Error(`${m} (promesa)`))
  }, marker)

  await phone.getByRole('button', { name: 'Reportar un problema' }).click()
  await phone.getByLabel('¿Qué pasó?').fill(`No me deja marcar listo, soy ${name}`)
  await shot(phone, 'reportar', info)
  await phone.getByRole('button', { name: 'Enviar' }).click()
  await expect(phone.getByText('Gracias. Quedó guardado')).toBeVisible()
  await phone.getByRole('button', { name: 'Cerrar' }).click()
  await shot(phone, 'sala', info)
  await shot(host, 'host-consola', info)

  const download = host.waitForEvent('download')
  await host.getByRole('button', { name: 'Descargar el último reporte' }).click()
  const file = await (await download).path()
  const md = readFileSync(file, 'utf8')
  expect(md).toContain(marker)
  expect(md).toContain(`${marker} (promesa)`)
  expect(md).toContain('promesa sin atrapar')
  expect(md).toContain('No me deja marcar listo, soy [nombre]')
  expect(md).not.toContain(name)
})

test('los source maps existen para el monitor pero no se sirven', async ({ request }) => {
  const html = await (await request.get('/play')).text()
  const js = /\/assets\/[\w.-]+\.js/.exec(html)?.[0]
  expect(js).toBeTruthy()
  expect((await request.get(js!)).status()).toBe(200)
  expect((await request.get(`${js}.map`)).status()).toBe(404)
})
