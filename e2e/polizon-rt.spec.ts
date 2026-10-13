// Polizón en tiempo real de punta a punta, con los celulares en horizontal moviendo el joystick: 5 celulares
// (caminar, eliminar de cerca, reportar, votar y ganar) y 10 celulares (todos caminan a la vez y reunión de
// emergencia). La pantalla principal nunca muestra posiciones.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, mismaBarra, mismaRespuesta, mismaTarjeta, openConsole, openGame, openHost, playerName, setMode, shot, startGame } from './helpers.ts'

const status = (p: Page) => p.getByTestId('pz-estado')
const VOTING = 'A votar: ¿quién es el polizón?'

async function readRole(p: Page): Promise<string> {
  const card = p.getByTestId('pz-rol')
  await card.dispatchEvent('pointerdown')
  const text = (await card.textContent()) ?? ''
  await card.dispatchEvent('pointerup')
  return text
}

/** Posición propia que el lienzo publica en data-yo. */
async function pos(p: Page): Promise<{ x: number; y: number }> {
  const v = await p.locator('.pzr-lienzo').getAttribute('data-yo')
  const [x, y] = (v ?? '0,0').split(',').map(Number)
  return { x: x!, y: y! }
}

/** Arrastra el joystick: dedo en la mitad izquierda, hacia (dx, dy), sostenido `ms`. */
async function joystick(p: Page, dx: number, dy: number, ms: number): Promise<void> {
  const zona = (await p.getByTestId('pzr-joystick').boundingBox())!
  const x0 = zona.x + zona.width * 0.4
  const y0 = zona.y + zona.height * 0.6
  await p.mouse.move(x0, y0)
  await p.mouse.down()
  await p.mouse.move(x0 + dx * 50, y0 + dy * 50, { steps: 4 })
  await p.waitForTimeout(ms)
  await p.mouse.up()
}

async function setup(browser: Browser, info: TestInfo, n: number, prefix: string) {
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const horizontal = { ...info.project.use, viewport: { width: 844, height: 390 } }
  const phones: Page[] = []
  for (let i = 0; i < n; i++) phones.push(await joinPhone(browser, host, horizontal, playerName(`${prefix}${i}`, info)))
  const names = phones.map((_, i) => playerName(`${prefix}${i}`, info))
  const game = await openGame(host, 'Polizón')
  await game.getByLabel('Tiempo de discusión').selectOption({ label: '60 segundos' })
  await startGame(host, 'Polizón')
  for (const p of phones) await expect(p.getByTestId('pzr-juego')).toBeVisible()
  await expect(status(host)).toHaveText('Haz tus tareas en silencio')
  for (const p of phones) await expect(p.locator('.pzr-lienzo')).toHaveAttribute('data-yo', /\d/)
  const roles = await Promise.all(phones.map(readRole))
  const impostors = roles.flatMap((r, i) => (r.includes('¡Eres polizón!') ? [i] : []))
  return { host, phones, names, impostors }
}

/** Todos mueven el joystick a la vez y cada quien se mueve; luego regresan. */
async function todosCaminan(phones: Page[]) {
  const antes = await Promise.all(phones.map(pos))
  await Promise.all(phones.map((p) => joystick(p, 0, -1, 300)))
  await phones[0]!.waitForTimeout(400)
  const despues = await Promise.all(phones.map(pos))
  despues.forEach((d, i) => expect(Math.hypot(d.x - antes[i]!.x, d.y - antes[i]!.y), `celular ${i}`).toBeGreaterThan(0.5))
  await Promise.all(phones.map((p) => joystick(p, 0, 1, 300)))
}

/** La pantalla principal nunca muestra personas en el plano. */
async function sinPosiciones(host: Page) {
  const mapa = host.getByTestId('pz-mapa')
  await expect(mapa).toBeVisible()
  await expect(mapa.locator('.pz-av')).toHaveCount(0)
  await expect(host.locator('.pzr-lienzo')).toHaveCount(0)
}

/** Porcentaje de píxeles del lienzo con luma mayor que 40 (la medida de la auditoría para el apagón). */
async function encendido(p: Page): Promise<number> {
  return p.locator('.pzr-lienzo').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data
    let on = 0
    for (let i = 0; i < d.length; i += 4) if (0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]! > 40) on++
    return (100 * on) / (d.length / 4)
  })
}

/** El polizón abre Sabotear hasta que puede (a los 30 s) y apaga las luces. */
async function apagarLuces(polizon: Page) {
  await expect
    .poll(
      async () => {
        await polizon.getByTestId('pz-sabotear-boton').click()
        await polizon.waitForTimeout(200)
        const luces = polizon.getByTestId('pz-sabotear').getByRole('button', { name: '💡 Luces' })
        if (await luces.isVisible()) {
          await luces.click()
          return true
        }
        await polizon.getByTestId('pz-respuesta').getByRole('button', { name: 'Cerrar' }).click()
        await polizon.waitForTimeout(1000)
        return false
      },
      { timeout: 45_000, intervals: [0] },
    )
    .toBe(true)
}

test.afterEach(closeContexts)

test('apagón: el celular del polizón se ve igual de oscuro que el de la tripulación (A-08)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(150_000)
  const { host, phones, impostors } = await setup(browser, info, 5, 'Q')
  const imp = impostors[0]!
  const crew = (imp + 1) % phones.length
  await apagarLuces(phones[imp]!)
  for (const p of phones) await expect(p.getByTestId('pz-sabotaje')).toBeVisible()
  await phones[imp]!.waitForTimeout(1000)
  const polizon = await encendido(phones[imp]!)
  const tripulante = await encendido(phones[crew]!)
  console.log(`Apagón: pantalla encendida del polizón ${polizon.toFixed(1)} % · del tripulante ${tripulante.toFixed(1)} %`)
  expect(Math.abs(polizon - tripulante), `polizón ${polizon.toFixed(1)} % · tripulante ${tripulante.toFixed(1)} %`).toBeLessThanOrEqual(3)
  await clearRoom(host)
})

test('5 celulares: caminar, eliminar de cerca, reportar, votar y ganar', async ({ browser }, info) => {
  test.setTimeout(240_000)
  const { host, phones, names, impostors } = await setup(browser, info, 5, 'R')
  expect(impostors).toHaveLength(1)
  const imp = impostors[0]!
  await todosCaminan(phones)
  await sinPosiciones(host)
  // Misma barra para todos; la captura del celular es siempre de un tripulante.
  const crew = (imp + 1) % phones.length
  await mismaBarra(phones[crew]!, phones[imp]!)
  // Antes de los 25 s, Eliminar y Sabotear abren la misma hoja para todos (la del polizón trae la espera) (A-01).
  for (const boton of ['pz-eliminar', 'pz-sabotear-boton']) await mismaRespuesta(phones[crew]!, phones[imp]!, boton)
  await mismaTarjeta(phones[crew]!, phones[imp]!, 'pz-rol')
  await shot(phones[crew]!, 'polizon-rt-celular', info)
  await shot(host, 'polizon-rt-host', info)

  // A los 25 s el polizón puede eliminar a quien tiene junto, en la mesa de la cafetería: Eliminar actúa al tocar.
  // Mientras tanto, tocarlo abre la hoja con la espera y se cierra.
  const kill = phones[imp]!.getByTestId('pz-eliminar')
  await shot(phones[imp]!, 'polizon-rt-polizon', info)
  const hoja = phones[imp]!.getByTestId('pz-respuesta')
  await expect
    .poll(
      async () => {
        await kill.click()
        await phones[imp]!.waitForTimeout(200)
        if (!(await hoja.isVisible())) return true
        await hoja.getByRole('button', { name: 'Cerrar' }).click()
        await phones[imp]!.waitForTimeout(800)
        return false
      },
      { timeout: 40_000, intervals: [0] },
    )
    .toBe(true)
  // Pasados los 30 s: la barra y la hoja de Sabotear siguen iguales para un tripulante vivo y el polizón.
  const vivo = await (async () => {
    for (let i = 0; i < phones.length; i++) if (i !== imp && !(await phones[i]!.getByTestId('pzr-donde').textContent())?.includes('Eres fantasma')) return i
    return -1
  })()
  await phones[imp]!.waitForTimeout(3000)
  await mismaBarra(phones[vivo]!, phones[imp]!)
  await mismaRespuesta(phones[vivo]!, phones[imp]!, 'pz-sabotear-boton')
  // Alguien de la tripulación ve el cuerpo y lo reporta.
  // «Reportar» siempre está; se activa solo a quien tiene un cuerpo a la vista.
  const reportar = phones.map((p) => p.getByRole('button', { name: 'Reportar cuerpo' }))
  const puede = async () => Promise.all(reportar.map(async (b) => (await b.isVisible()) && (await b.isEnabled())))
  await expect.poll(async () => (await puede()).some(Boolean), { timeout: 10_000 }).toBe(true)
  const quien = (await puede()).findIndex(Boolean)
  await reportar[quien]!.click()
  await expect(status(host)).toContainText('encontró el cuerpo', { timeout: 10_000 })
  await expect(host.locator('.pz-dead')).toHaveCount(1)

  // Votación: la tripulación viva vota por el polizón y él salta.
  for (const p of phones) await expect(status(p)).toHaveText(VOTING, { timeout: 100_000 })
  const vivos = await Promise.all(phones.map(async (p) => (await p.getByText('Los fantasmas no votan.').count()) === 0))
  for (let i = 0; i < phones.length; i++) {
    if (!vivos[i]) continue
    if (i === imp) await phones[i]!.getByRole('button', { name: 'Saltar voto' }).click()
    else await phones[i]!.getByTestId('pz-votar').getByRole('button', { name: names[imp] }).click()
  }
  // Con un solo polizón expulsado, gana la tripulación.
  await expect(status(host)).toContainText('Ganó la tripulación', { timeout: 20_000 })
  await shot(host, 'polizon-rt-host-resultado', info)
  await shot(phones[imp]!, 'polizon-rt-resultado', info)
  await clearRoom(host)
})

test('10 celulares: todos caminan a la vez y reunión de emergencia', async ({ browser }, info) => {
  test.setTimeout(300_000)
  const { host, phones, impostors } = await setup(browser, info, 10, 'T')
  expect(impostors).toHaveLength(2)
  await todosCaminan(phones)
  await todosCaminan(phones)
  await sinPosiciones(host)
  // Botón de emergencia: en la mesa de la cafetería, a los 15 s.
  const crew = phones.findIndex((_, i) => !impostors.includes(i))
  await mismaBarra(phones[crew]!, phones[impostors[0]!]!)
  const emergencia = phones[crew]!.getByRole('button', { name: 'Reunión de emergencia' })
  await expect(emergencia).toBeEnabled({ timeout: 30_000 })
  // Alguien va caminando cuando empieza la reunión: su pulgar se queda en el joystick (A-16).
  const caminante = phones[(crew + 1) % phones.length]!
  const zona = (await caminante.getByTestId('pzr-joystick').boundingBox())!
  await caminante.mouse.move(zona.x + zona.width * 0.4, zona.y + zona.height * 0.6)
  await caminante.mouse.down()
  await caminante.mouse.move(zona.x + zona.width * 0.4 + 50, zona.y + zona.height * 0.6, { steps: 4 })
  await emergencia.click()
  await expect(status(host)).toContainText('emergencia', { timeout: 10_000 })
  for (const p of phones) await expect(status(p)).toHaveText(VOTING, { timeout: 100_000 })
  for (const p of phones) {
    const saltar = p.getByRole('button', { name: 'Saltar voto' })
    // El caminante no suelta el joystick: vota sin mover el puntero.
    await (p === caminante ? saltar.dispatchEvent('click') : saltar.click())
  }
  // Tras el resultado se sigue jugando: el caminante no ha vuelto a tocar el joystick, así que su celular no manda
  // ninguna dirección y no camina solo (junto a la mesa, la dirección vieja puede chocar y no moverlo: por eso no
  // basta la posición).
  for (const p of phones) await expect(p.getByTestId('pzr-juego')).toBeVisible({ timeout: 20_000 })
  await caminante.waitForTimeout(600)
  await expect(caminante.locator('.pzr-lienzo')).toHaveAttribute('data-joystick', '0.00,0.00')
  const quieto0 = await pos(caminante)
  await caminante.waitForTimeout(1200)
  const quieto1 = await pos(caminante)
  expect(Math.hypot(quieto1.x - quieto0.x, quieto1.y - quieto0.y), 'el personaje caminó solo tras la reunión').toBeLessThan(0.2)
  await caminante.mouse.up()
  await todosCaminan(phones)
  // Ciclo de eventos del servidor con 10 jugadores caminando: en la consola.
  await openConsole(host)
  await expect(host.getByText(/Retraso del servidor/)).toBeVisible()
  const texto = (await host.getByText(/Retraso del servidor/).textContent()) ?? ''
  const ms = Number(/([\d.]+)\s*ms/.exec(texto)?.[1] ?? 'NaN')
  console.log(`Ciclo de eventos con 10 celulares caminando: ${ms} ms`)
  expect(ms).toBeLessThan(20)
  await clearRoom(host)
})
