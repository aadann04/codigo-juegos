// Ocho locos de punta a punta. Dos celulares juegan tocando
// cartas (y el palo, cuando es un 8), roban y, cuando a alguien le queda una, a los dos les sale el mismo botón
// «¡Última!» en el mismo lugar; la ronda termina con la tabla de puntos en la pantalla principal. Con 8 celulares,
// la pantalla principal cabe en 1920 × 1080. Y un celular chico contra el bot: la mano y los botones caben. En cada
// turno, cada carta de la mano deja a la vista al menos 24 px para el dedo, y la prueba toca esa parte (no el centro,
// que en un abanico apretado queda debajo de la carta de al lado); con manos grandes (hasta 40), en el iPhone SE.
import { expect, test, type Page } from '@playwright/test'
import { cabePrincipal, clearRoom, closeContexts, joinPhone, openConsole, openHost, playerName, setMode, shot, startGame, zonasTocables, type ZonaTocable } from './helpers.ts'

const estado = (p: Page) => p.getByTestId('ocho-estado')
const jugadas = async (p: Page) => Number(await p.locator('.ocho-phone').getAttribute('data-jugadas'))

async function iniciar(host: Page) {
  await openConsole(host)
  // Como el botón de pruebas que reemplaza: el asiento que falte lo ocupa un bot.
  await host.getByRole('checkbox', { name: 'Completar con bots' }).check()
  await startGame(host, 'Ocho locos')
}

/** Lo mínimo que una carta debe dejar a la vista para que el dedo le atine. */
const DEDO = 24

/**
 * Cada carta de la mano (`raiz`) deja a la vista un cuadro de `DEDO` px o más; devuelve dónde tocar cada una. Espera a
 * que terminen de llegar las cartas repartidas o robadas.
 */
async function zonasMano(p: Page, raiz: string): Promise<ZonaTocable[]> {
  await p.locator(raiz).evaluate((el) => el.scrollIntoView({ block: 'nearest' }))
  // Las cartas se miden quietas: mientras llegan del mazo, el toque caería donde ya no están.
  await p.locator(raiz).evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))))
  let zonas: ZonaTocable[] = []
  await expect(async () => {
    zonas = await zonasTocables(p, raiz, 'button.carta')
    for (const z of zonas) expect(z.lado, `la carta ${z.id} deja ${z.lado} px a la vista`).toBeGreaterThanOrEqual(DEDO)
  }).toPass({ timeout: 5000 })
  return zonas
}

/** Toca una carta en la parte que se ve, como un dedo. */
async function tocarCarta(p: Page, zonas: ZonaTocable[], codigo: string) {
  const z = zonas.find((q) => q.id === codigo)!
  await p.touchscreen.tap(z.x, z.y)
}

/** Juega el turno: la primera carta que sirve (si es un 8, pide corazones); si no hay, roba o pasa. */
async function jugarTurno(p: Page) {
  const antes = await jugadas(p)
  const jugable = p.getByTestId('ocho-mano').locator('button.carta:not([disabled])')
  const zonas = await zonasMano(p, '[data-testid="ocho-mano"]')
  if ((await jugable.count()) > 0) {
    const carta = jugable.first()
    const codigo = (await carta.getAttribute('data-carta'))!
    await tocarCarta(p, zonas, codigo)
    await expect(carta).toHaveClass(/elegida/)
    await p.getByTestId('ocho-jugar').click()
    if (codigo.startsWith('8')) await p.getByTestId('ocho-palo-corazones').click()
  } else if (await p.getByTestId('ocho-robar').isVisible()) {
    await p.getByTestId('ocho-robar').click()
  } else {
    await p.getByTestId('ocho-pasar').click()
  }
  await expect.poll(() => jugadas(p)).toBeGreaterThan(antes)
}

test.afterEach(closeContexts)

test('2 celulares: juegan, roban, «¡Última!» igual para los dos y la ronda termina con los puntos', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Pantalla principal')
  const a = await joinPhone(browser, host, info.project.use, playerName('Ocha', info))
  const b = await joinPhone(browser, host, info.project.use, playerName('Ochb', info))
  await iniciar(host)
  for (const p of [a, b]) await expect(p.getByTestId('ocho-mano').locator('.carta')).toHaveCount(7)
  await expect(host.getByTestId('ocho-pila-principal-arriba')).toBeVisible()
  await shot(a, 'ocho-celular', info)
  await shot(host, 'ocho-host', info)

  let vioUltima = false
  let ventanas = 0
  for (let k = 0; k < 200; k++) {
    if (await host.getByTestId('ocho-puntos').isVisible()) break
    // «¡Última!»: el mismo botón, en el mismo lugar, en los dos celulares; lo toca quien tiene una carta.
    if (await a.getByTestId('ocho-ultima').isVisible()) {
      await expect(b.getByTestId('ocho-ultima')).toBeVisible()
      // Cuando termina de aparecer (220 ms), mismo lugar y tamaño en los dos.
      await a.waitForTimeout(300)
      const caja = async (p: Page) => {
        const c = (await p.getByTestId('ocho-ultima').boundingBox().catch(() => null)) ?? { x: 0, y: 0, width: 0, height: 0 }
        return [c.x, c.y, c.width, c.height].map(Math.round)
      }
      const [ca, cb] = [await caja(a), await caja(b)]
      // Si la ventana ya se cerró (3 s), no hay qué comparar.
      if (ca[2] && cb[2]) expect(ca).toEqual(cb)
      const dueno = (await estado(a).textContent())!.includes('¡Te queda una!') ? a : b
      // Capturas: la pantalla principal en la primera ventana y el celular en la segunda (cada una tarda más que
      // los 3 s de la ventana, así que esas veces nadie la toca).
      if (ventanas === 0) await shot(host, 'ocho-host-ultima', info)
      else if (ventanas === 1) await shot(a, 'ocho-ultima', info)
      else await dueno.getByTestId('ocho-ultima').click({ timeout: 2000 }).catch(() => {})
      ventanas++
      vioUltima = true
      await expect(a.getByTestId('ocho-ultima')).toBeHidden({ timeout: 5000 })
      continue
    }
    const turno = (await estado(a).textContent()) === '¡Te toca!' ? a : (await estado(b).textContent()) === '¡Te toca!' ? b : null
    if (!turno) {
      await a.waitForTimeout(150)
      continue
    }
    await jugarTurno(turno)
  }
  await expect(host.getByTestId('ocho-puntos')).toBeVisible()
  await expect(host.getByTestId('ocho-estado')).toContainText('ganó la ronda')
  for (const p of [a, b]) await expect(p.getByTestId('ocho-fin-ronda')).toBeVisible()
  await shot(host, 'ocho-host-fin-ronda', info)
  await shot(a, 'ocho-fin-ronda', info)
  // Si en la ronda nadie llegó a una carta (puede pasar si se acaba robando), la ventana la revisa la prueba de reglas.
  if (!vioUltima) info.annotations.push({ type: 'nota', description: 'Esta ronda no abrió la ventana de «¡Última!»' })
  // La siguiente ronda empieza sola.
  await expect(a.getByTestId('ocho-mano')).toBeVisible({ timeout: 15_000 })
  await expect(a.getByText('Ronda 2 de 3')).toBeVisible()
  await clearRoom(host)
})

test('8 celulares: juegan unas vueltas y la pantalla principal cabe en 1920 × 1080', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 2')
  test.setTimeout(300_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Pantalla principal')
  const ps: Page[] = []
  for (let i = 0; i < 8; i++) ps.push(await joinPhone(browser, host, info.project.use, playerName(`Och${i}`, info)))
  await iniciar(host)
  for (const p of ps) await expect(p.getByTestId('ocho-mano').locator('.carta')).toHaveCount(5)
  // Dos barajas: 104 cartas, menos 40 repartidas y la de la pila.
  await expect(host.locator('.ocho-public .mazo-cuenta')).toHaveText('63')
  for (let k = 0; k < 16; k++) {
    let turno: Page | null = null
    await expect(async () => {
      for (const p of ps) if ((await estado(p).textContent()) === '¡Te toca!') turno = p
      if (!turno) {
        const ultima = ps[0]!.getByTestId('ocho-ultima')
        if (await ultima.isVisible()) await ultima.click().catch(() => {})
      }
      expect(turno).not.toBeNull()
    }).toPass({ timeout: 15_000 })
    await jugarTurno(turno!)
  }
  await cabePrincipal(host, '.ocho-public', '[data-testid="ocho-estado"]')
  await clearRoom(host)
})

test('celular chico contra el bot: la mano, la mesa y los botones caben sin desplazarse', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 2')
  test.setTimeout(120_000)
  const host = await openHost(browser, info, '/host?pruebas')
  await setMode(host, 'Cada celular')
  const p = await joinPhone(browser, host, { ...info.project.use, viewport: { width: 375, height: 667 } }, playerName('Ochc', info))
  await iniciar(host)
  await expect(estado(p)).toContainText('¡Te toca!', { timeout: 15_000 })
  await expect(async () => {
    const mano = (await p.getByTestId('ocho-mano').boundingBox())!
    const barra = (await p.locator('.bottom-bar').boundingBox())!
    const mesa = (await p.locator('.ocho-mesa').boundingBox())!
    expect(mesa.y).toBeGreaterThanOrEqual(0)
    // Las cartas de la mano se ven completas arriba de la barra de botones.
    const cartas = await p.getByTestId('ocho-mano').locator('.carta').evaluateAll((cs) => cs.map((c) => c.getBoundingClientRect().bottom))
    expect(Math.max(...cartas)).toBeLessThanOrEqual(barra.y + 24)
    expect(mano.x).toBeGreaterThanOrEqual(0)
    expect(mano.x + mano.width).toBeLessThanOrEqual(375)
  }).toPass({ timeout: 5000 })
  // Nada ensancha la página: si algo se sale, el celular la aleja y los toques caen en otro lado.
  expect(await p.evaluate(() => [innerWidth, document.scrollingElement!.scrollWidth])).toEqual([375, 375])
  await jugarTurno(p)
  // El bot contesta.
  await expect(estado(p)).toContainText(/¡Te toca!|le queda una|Te queda una/, { timeout: 20_000 })

  // Manos grandes, que en una partida casi nunca salen: la misma mano en la guía visual, al ancho que tiene en el juego.
  const ancho = await p.getByTestId('ocho-mano').evaluate((el) => el.clientWidth)
  const guia = await p.context().newPage()
  for (const n of [10, 16, 24, 40]) {
    await guia.goto(`/kit?mano=${n}`)
    await guia.getByTestId('guia-mano-caja').evaluate((el, w) => ((el as HTMLElement).style.width = `${w}px`), ancho)
    await expect(guia.getByTestId('guia-mano').locator('.carta')).toHaveCount(n)
    const zonas = await zonasMano(guia, '[data-testid="guia-mano"]')
    // Y el toque en la parte que se ve escoge esa carta, también en la que menos se ve.
    const chica = zonas.reduce((a, b) => (b.lado < a.lado ? b : a))
    await tocarCarta(guia, zonas, chica.id)
    await expect(guia.locator(`[data-carta="${chica.id}"]`)).toHaveClass(/elegida/)
  }
  await clearRoom(host)
})
