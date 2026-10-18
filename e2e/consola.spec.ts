// La consola del anfitrión en la pantalla principal: lo que no debe quedarse a la vista del salón.
import { closeContexts, openConsole } from './helpers.ts'
import { expect, test } from '@playwright/test'

test.afterEach(closeContexts)

test('la clave de anfitrión se oculta sola a los 30 s o al tocar «Ocultar la clave» (A-44)', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const host = await ctx.newPage()
  // Reloj falso que corre normal hasta que la prueba lo adelanta.
  await host.clock.install()
  await host.goto('/host')
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  await openConsole(host)

  const generar = host.getByRole('button', { name: 'Generar clave para mi celular' })
  const clave = host.locator('.key-reveal')
  await generar.click()
  await expect(clave).toContainText('Se oculta en 30 s')
  await host.clock.runFor(25_000)
  await expect(clave).toContainText('Se oculta en 5 s')
  await host.clock.runFor(5_500)
  await expect(clave).toHaveCount(0)
  await expect(generar).toBeVisible()

  await generar.click()
  await expect(clave).toBeVisible()
  await host.getByRole('button', { name: 'Ocultar la clave' }).click()
  await expect(clave).toHaveCount(0)
  await expect(generar).toBeVisible()
})
