// Los 5 retos de Polizón (los usan las dos versiones) se completan con el dedo en la guía en vivo (/kit): cables del
// proyector, regar plantas, sacar copias, deslizar la credencial y borrar el pizarrón.
import { expect, test, type Locator, type Page } from '@playwright/test'
import { closeContexts, shot } from './helpers.ts'

test.afterEach(closeContexts)

async function centro(l: Locator) {
  const b = (await l.boundingBox())!
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** Arrastra de un punto a otro en `pasos` movimientos separados por `ms`. */
async function arrastrar(page: Page, a: { x: number; y: number }, b: { x: number; y: number }, pasos = 10, ms = 0) {
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  for (let k = 1; k <= pasos; k++) {
    await page.mouse.move(a.x + ((b.x - a.x) * k) / pasos, a.y + ((b.y - a.y) * k) / pasos)
    if (ms) await page.waitForTimeout(ms)
  }
  await page.mouse.up()
}

const listo = (reto: Locator) => expect(reto.getByRole('status')).toHaveText('Reto completo')

test('los 5 retos se completan con el dedo', async ({ page }, info) => {
  test.setTimeout(90_000)
  await page.goto('/kit')
  const cables = page.getByTestId('reto-proyector')
  await expect(cables).toBeVisible()

  // Cables: cada uno a su enchufe (mismo color y forma). Uno se conecta con dos toques en lugar de arrastrar.
  await cables.scrollIntoViewIfNeeded()
  for (let i = 0; i < 4; i++) {
    const cable = await centro(cables.locator(`[data-cable="${i}"] circle`).last())
    const puerto = await centro(cables.locator(`[data-puerto="${i}"] circle`).first())
    if (i === 3) {
      await page.mouse.click(cable.x, cable.y)
      await page.mouse.click(puerto.x, puerto.y)
    } else await arrastrar(page, cable, puerto)
  }
  await listo(cables)

  // Plantas: mantener presionada cada maceta.
  const plantas = page.getByTestId('reto-plantas')
  await plantas.scrollIntoViewIfNeeded()
  for (let i = 0; i < 3; i++) {
    const m = await centro(plantas.locator(`[data-maceta="${i}"] rect`).first())
    await page.mouse.move(m.x, m.y)
    await page.mouse.down()
    await page.waitForTimeout(1600)
    await page.mouse.up()
  }
  await listo(plantas)

  // Copias: botón verde, tomar la hoja; cuatro veces.
  const copias = page.getByTestId('reto-copias')
  await copias.scrollIntoViewIfNeeded()
  for (let i = 0; i < 4; i++) {
    await copias.locator('[data-boton="copiar"]').click()
    await copias.locator('[data-hoja]').click()
  }
  await listo(copias)

  // Credencial: muy rápido falla; a buen ritmo pasa.
  const cred = page.getByTestId('reto-credencial')
  await cred.scrollIntoViewIfNeeded()
  const tarjeta = cred.locator('[data-credencial]')
  const lienzo = (await cred.locator('svg').boundingBox())!
  const escala = lienzo.width / 320
  const deslizar = async (ms: number) => {
    const a = await centro(tarjeta)
    await arrastrar(page, a, { x: a.x + 220 * escala, y: a.y }, 16, ms)
  }
  await deslizar(0)
  await expect(cred.getByText('Muy rápido')).toBeVisible()
  await expect(cred.getByRole('status').last()).toHaveText('Sin completar')
  await page.waitForTimeout(400)
  await deslizar(55)
  await listo(cred)

  // Pizarrón: frotar de un lado a otro sobre los dos renglones de garabatos.
  const piz = page.getByTestId('reto-pizarron')
  await piz.scrollIntoViewIfNeeded()
  const caja = (await piz.locator('svg').boundingBox())!
  const s = caja.width / 320
  const punto = (x: number, y: number) => ({ x: caja.x + x * s, y: caja.y + y * s })
  for (const y of [70, 150])
    for (let pasada = 0; pasada < 4; pasada++) await arrastrar(page, punto(24, y + (pasada % 2 ? 8 : -8)), punto(296, y + (pasada % 2 ? -8 : 8)), 30)
  await listo(piz)
  await shot(page, 'retos', info)
})
