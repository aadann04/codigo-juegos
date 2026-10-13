// A-21: los atajos de la pantalla principal (M cambia de modo, Esc pliega la consola) no se disparan mientras se
// escribe en «Reportar un problema», y Esc con el diálogo abierto cierra solo el diálogo.
import { expect, test } from '@playwright/test'
import { closeContexts, openHost, setMode } from './helpers.ts'

test.afterEach(closeContexts)

test('escribir una «m» en «Reportar un problema» no cambia el modo, y Esc cierra solo el diálogo (A-21)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  await host.getByRole('button', { name: 'Reportar un problema' }).click()
  const dialogo = host.getByRole('dialog', { name: 'Reportar un problema' })
  // Tecla por tecla, como alguien escribiendo en la Mac.
  await dialogo.getByRole('textbox', { name: '¿Qué pasó?' }).pressSequentially('el mapa se trabó en la mesa')
  await expect(dialogo.getByRole('textbox', { name: '¿Qué pasó?' })).toHaveValue('el mapa se trabó en la mesa')
  // Un cambio de modo llega en menos de 1 s: se espera antes de revisar que no hubo.
  await host.waitForTimeout(1500)
  await expect(host.getByRole('radio', { name: 'Pantalla principal' })).toHaveAttribute('aria-checked', 'true')
  await host.keyboard.press('Escape')
  await expect(dialogo).toHaveCount(0)
  await expect(host.getByRole('heading', { name: 'Consola' })).toBeVisible()
})
