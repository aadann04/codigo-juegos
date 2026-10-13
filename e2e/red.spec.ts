// A-27: si la computadora no tiene dirección de red local (red con IP pública o 100.64/10), el QR dice «localhost»
// y nadie puede entrar: /host lo dice claro. Se adapta a la red de la máquina donde corre la prueba.
import { expect, test } from '@playwright/test'
import { closeContexts, openHost } from './helpers.ts'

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
