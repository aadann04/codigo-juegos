// Capturas de la dirección del piloto gráfico (Batalla naval con el estilo nuevo). No es parte de `pnpm e2e`: corre
// solo con PILOTO=1 y deja las imágenes en capturas/piloto-naval/. La pantalla principal va a 1920 × 1080 y los
// celulares con el proyecto que se escoja (cap-pixel: Pixel 7).
//   PILOTO=1 npx playwright test e2e/piloto-naval.spec.ts --project=cap-pixel
import { expect, test, type Page } from '@playwright/test'
import { closeContexts, joinPhone, openHost, playerName, setMode, startGame } from './helpers.ts'

const LETRAS = 'ABCDEFGHIJ'
const nombre = (x: number, y: number) => `${LETRAS[x]}${y + 1}`
const estado = (p: Page) => p.getByTestId('naval-estado')

/** Barcos de la flota de un celular, cada uno con sus casillas, en el orden de la flota. */
async function barcos(p: Page): Promise<string[][]> {
  const datos = await p.getByTestId('naval-flota').locator('[data-barco]').evaluateAll((gs) => gs.map((g) => g.getAttribute('data-barco')!))
  return datos.map((b) => {
    const [x, y, o, n] = b.split(',')
    return Array.from({ length: Number(n) }, (_, i) => (o === 'h' ? nombre(Number(x) + i, Number(y)) : nombre(Number(x), Number(y) + i)))
  })
}

async function captura(p: Page, n: string) {
  await expect(p.locator('.naval-escena canvas')).toBeAttached({ timeout: 10_000 })
  await p.waitForTimeout(1200)
  await p.evaluate(() => {
    for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish()
  })
  await p.screenshot({ path: `capturas/piloto-naval/${n}.png` })
}

test.afterEach(closeContexts)

test('capturas de la dirección: pantalla principal y celular', async ({ browser }, info) => {
  test.skip(!process.env.PILOTO, 'Solo con PILOTO=1')
  test.setTimeout(180_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Pantalla principal')
  const a = await joinPhone(browser, host, info.project.use, playerName('Marina', info))
  const b = await joinPhone(browser, host, info.project.use, playerName('Bruno', info))
  for (const p of [host, a, b]) await p.evaluate(() => localStorage.setItem('recreo.piloto.naval', '1'))
  await startGame(host, 'Batalla naval')
  for (const p of [a, b]) await expect(estado(p)).toHaveText('Coloca tu flota')
  // Escoge el acorazado para que se vea el barco elegido.
  const acorazado = (await barcos(a))[1]![0]!
  await a.getByTestId('naval-flota').locator(`[data-casilla="${acorazado}"]`).click()
  await captura(a, 'celular-colocar')

  const flotaA = await barcos(a)
  const flotaB = await barcos(b)
  for (const p of [a, b]) await p.getByRole('button', { name: 'Listo' }).click()
  await expect.poll(async () => `${await estado(a).textContent()} ${await estado(b).textContent()}`).toContain('¡Te toca!')
  const [primero, segundo] = (await estado(a).textContent())!.includes('¡Te toca!') ? [a, b] : [b, a]
  const suya = primero === a ? flotaB : flotaA
  const mia = primero === a ? flotaA : flotaB
  const agua = (flota: string[][]) => {
    const ocupadas = new Set(flota.flat())
    return Array.from({ length: 100 }, (_, i) => nombre(i % 10, Math.floor(i / 10))).filter((c) => !ocupadas.has(c))
  }
  // El primero hunde el destructor y le da dos veces al portaaviones; los dos fallan algunas.
  const tirosPrimero = [suya[4]![0]!, agua(suya)[23]!, suya[4]![1]!, suya[0]![1]!, agua(suya)[61]!, suya[0]![2]!, agua(suya)[40]!]
  const tirosSegundo = [agua(mia)[12]!, mia[2]![1]!, agua(mia)[55]!, agua(mia)[70]!, mia[1]![0]!, agua(mia)[33]!, agua(mia)[8]!]
  const disparar = async (p: Page, c: string) => {
    await expect(estado(p)).toContainText('¡Te toca!')
    await p.getByTestId('naval-mira').locator(`[data-casilla="${c}"]`).click()
    await p.getByTestId('naval-disparar').click()
  }
  for (let i = 0; i < tirosPrimero.length; i++) {
    await disparar(primero, tirosPrimero[i]!)
    await disparar(segundo, tirosSegundo[i]!)
  }
  // El primero apunta (sin disparar) para que se vea la mira.
  await expect(estado(primero)).toContainText('¡Te toca!')
  await primero.getByTestId('naval-mira').locator(`[data-casilla="${agua(suya)[47]!}"]`).click()
  await captura(primero, 'celular-batalla')
  await captura(host, 'principal-batalla')
})
