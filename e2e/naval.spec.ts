// Batalla naval de punta a punta. Dos celulares colocan (uno
// mueve un barco tocando y luego arrastrándolo, el otro usa «Al azar»), disparan hasta hundir toda una flota y piden revancha; de reojo,
// ningún celular muestra su flota mientras no se sostiene «Ver tu flota» (ni en su espejo, `data-barcos-propios`).
// Y un celular chico contra el bot. Con NAVAL_PILOTO=1 corre igual con el estilo nuevo (el piloto gráfico).
import { expect, test, type Page } from '@playwright/test'
import { cabePrincipal, clearRoom, closeContexts, joinPhone, openConsole, openHost, playerName, setMode, shot, startGame } from './helpers.ts'

const LETRAS = 'ABCDEFGHIJ'
const nombre = (x: number, y: number) => `${LETRAS[x]}${y + 1}`
const estado = (p: Page) => p.getByTestId('naval-estado')

/** Casillas de la flota que dibuja un celular (data-barco = «x,y,h|v,largo»). */
async function flota(p: Page): Promise<string[]> {
  const barcos = await p.getByTestId('naval-flota').locator('[data-barco]').evaluateAll((gs) => gs.map((g) => g.getAttribute('data-barco')!))
  return barcos.flatMap((b) => {
    const [x, y, o, n] = b.split(',')
    return Array.from({ length: Number(n) }, (_, i) => (o === 'h' ? nombre(Number(x) + i, Number(y)) : nombre(Number(x), Number(y) + i)))
  })
}

/** Con NAVAL_PILOTO=1, prende el estilo nuevo en la pantalla principal y en los celulares antes de empezar. */
async function piloto(...ps: Page[]) {
  if (process.env.NAVAL_PILOTO) for (const p of ps) await p.evaluate(() => localStorage.setItem('recreo.piloto.naval', '1'))
}

async function iniciar(host: Page) {
  await openConsole(host)
  // Como el botón de pruebas que reemplaza: el asiento que falte lo ocupa un bot.
  await host.getByRole('checkbox', { name: 'Completar con bots' }).check()
  await startGame(host, 'Batalla naval')
}

async function disparar(p: Page, casillas: string[]) {
  for (const c of casillas) await p.getByTestId('naval-mira').locator(`[data-casilla="${c}"]`).click()
  await p.getByTestId('naval-disparar').click()
}

test.afterEach(closeContexts)

test('2 celulares: colocar, disparar hasta hundir toda la flota y revancha; de reojo no se ve ninguna flota', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Pantalla principal')
  const a = await joinPhone(browser, host, info.project.use, playerName('Nava', info))
  const b = await joinPhone(browser, host, info.project.use, playerName('Navb', info))
  await piloto(host, a, b)
  await iniciar(host)
  for (const p of [a, b]) await expect(estado(p)).toHaveText('Coloca tu flota')
  await shot(a, 'naval-colocar', info)

  // A escoge su destructor (el último barco) y lo lleva a otra casilla; B usa «Al azar».
  const destructor = a.getByTestId('naval-flota').locator('[data-barco]').last()
  const antes = (await destructor.getAttribute('data-barco'))!
  const [dx, dy] = antes.split(',').map(Number)
  await a.getByTestId('naval-flota').locator(`[data-casilla="${nombre(dx!, dy!)}"]`).click()
  const ocupadas = new Set(await flota(a))
  for (const c of Array.from({ length: 100 }, (_, i) => nombre(i % 10, Math.floor(i / 10))).filter((x) => !ocupadas.has(x))) {
    await a.getByTestId('naval-flota').locator(`[data-casilla="${c}"]`).click()
    if ((await destructor.getAttribute('data-barco')) !== antes) break
  }
  await expect(destructor).not.toHaveAttribute('data-barco', antes)
  // Y luego lo arrastra a otra parte, sin que se gire (el plan: «Arrastrar, tocar para girar o “Al azar”»).
  const tras = (await destructor.getAttribute('data-barco'))!
  const [tx, ty, orientacion] = tras.split(',')
  const centro = async (c: string) => {
    const caja = (await a.getByTestId('naval-flota').locator(`[data-casilla="${c}"]`).boundingBox())!
    return [caja.x + caja.width / 2, caja.y + caja.height / 2] as const
  }
  const ocupadas2 = new Set(await flota(a))
  for (const c of Array.from({ length: 100 }, (_, i) => nombre(i % 10, Math.floor(i / 10))).filter((x) => !ocupadas2.has(x))) {
    const [x0, y0] = await centro(nombre(Number(tx), Number(ty)))
    const [x1, y1] = await centro(c)
    await a.mouse.move(x0, y0)
    await a.mouse.down()
    await a.mouse.move(x1, y1, { steps: 6 })
    await a.mouse.up()
    if ((await destructor.getAttribute('data-barco')) !== tras) break
  }
  await expect(destructor).not.toHaveAttribute('data-barco', tras)
  expect((await destructor.getAttribute('data-barco'))!.split(',')[2]).toBe(orientacion)
  const flotaB0 = await flota(b)
  await b.getByRole('button', { name: 'Al azar' }).click()
  await expect.poll(() => flota(b)).not.toEqual(flotaB0)

  // Antes de «Listo», cada quien lee su flota (en la batalla solo se ve sosteniendo «Ver tu flota»).
  const flotaA = await flota(a)
  const flotaB = await flota(b)
  await a.getByRole('button', { name: 'Listo' }).click()
  await expect(a.getByText(/Esperando a/)).toBeVisible()
  await b.getByRole('button', { name: 'Listo' }).click()

  // ¿Quién empieza? El asiento 0: el que dice «¡Te toca!».
  await expect.poll(async () => `${await estado(a).textContent()} ${await estado(b).textContent()}`).toContain('¡Te toca!')
  const [primero, segundo] = (await estado(a).textContent())!.includes('¡Te toca!') ? [a, b] : [b, a]
  const blancos = primero === a ? flotaB : flotaA
  const delOtro = new Set(primero === a ? flotaA : flotaB)
  const agua = Array.from({ length: 100 }, (_, i) => nombre(i % 10, Math.floor(i / 10))).filter((c) => !delOtro.has(c))

  // De reojo: en la batalla ningún celular dibuja su flota mientras no se sostiene «Ver tu flota».
  for (const p of [a, b]) {
    await expect(p.locator('.naval-barco.propio')).toHaveCount(0)
    await expect(p.getByTestId('naval-espejo')).toHaveAttribute('data-barcos-propios', '0')
    await expect(p.getByTestId('naval-ver-flota')).toBeVisible()
    await expect(p.getByTestId('naval-disparar')).toBeVisible()
  }
  await primero.getByTestId('naval-ver-flota').dispatchEvent('pointerdown')
  await expect(primero.locator('.naval-barco.propio')).toHaveCount(5)
  await expect(primero.getByTestId('naval-espejo')).toHaveAttribute('data-barcos-propios', '5')
  await expect(segundo.getByTestId('naval-espejo')).toHaveAttribute('data-barcos-propios', '0')
  await primero.getByTestId('naval-ver-flota').dispatchEvent('pointerup')
  await expect(primero.locator('.naval-barco.propio')).toHaveCount(0)
  await expect(primero.getByTestId('naval-espejo')).toHaveAttribute('data-barcos-propios', '0')
  await shot(host, 'naval-host-colocado', info)

  // El primero hunde la flota del otro; el otro tira al agua.
  for (const [i, c] of blancos.entries()) {
    await expect(estado(primero)).toContainText('¡Te toca!')
    await disparar(primero, [c])
    if (i === blancos.length - 1) break
    if (i === 3) {
      await shot(primero, 'naval-batalla', info)
      await shot(host, 'naval-host-batalla', info)
      // Criterio 4: la pantalla principal cabe en 1920 × 1080 y su letra no baja de 18 px (24 en el estado).
      await cabePrincipal(host, '.naval-public', '[data-testid="naval-estado"]')
    }
    await expect(estado(segundo)).toContainText('¡Te toca!')
    await disparar(segundo, [agua[i]!])
  }
  await expect(estado(primero)).toContainText('¡Ganaste!')
  await expect(estado(segundo)).toContainText('Ganó')
  await expect(estado(host)).toContainText('Ganó')
  await expect(host.getByTestId('naval-aguas-0').locator('.naval-barco.revelado').or(host.getByTestId('naval-aguas-1').locator('.naval-barco.revelado')).first()).toBeVisible()
  await shot(host, 'naval-host-resultado', info)
  await shot(segundo, 'naval-resultado', info)

  for (const p of [a, b]) await p.getByRole('button', { name: 'Revancha' }).click()
  for (const p of [a, b]) await expect(estado(p)).toHaveText('Coloca tu flota')
  await clearRoom(host)
})

test('celular chico contra el bot: todo cabe sin desplazarse y el bot contesta', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 2')
  test.setTimeout(120_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Cada celular')
  const chica = { ...info.project.use, viewport: { width: 375, height: 667 } }
  const p = await joinPhone(browser, host, chica, playerName('Navc', info))
  await piloto(host, p)
  await iniciar(host)
  await expect(estado(p)).toHaveText('Coloca tu flota')
  const dentro = async (testId: string) => {
    await expect(async () => {
      const c = (await p.getByTestId(testId).boundingBox())!
      expect(c.y).toBeGreaterThanOrEqual(0)
      expect(c.y + c.height).toBeLessThanOrEqual(667)
    }).toPass({ timeout: 3000 })
  }
  await dentro('naval-flota')
  await expect(p.getByRole('button', { name: 'Listo' })).toBeInViewport()
  await p.getByRole('button', { name: 'Listo' }).click()
  // Contra el bot: el bot dice «Listo» solo; si empieza él, dispara y luego te toca.
  await expect(estado(p)).toContainText('¡Te toca!', { timeout: 15_000 })
  await dentro('naval-mira')
  await expect(p.getByTestId('naval-disparar')).toBeInViewport()
  expect(await p.evaluate(() => window.scrollY)).toBe(0)
  // Un tiro, y el bot contesta.
  await disparar(p, ['E5'])
  await expect(p.getByTestId('naval-salva')).toBeVisible()
  await expect(estado(p)).toContainText('¡Te toca!', { timeout: 15_000 })
  await clearRoom(host)
})
