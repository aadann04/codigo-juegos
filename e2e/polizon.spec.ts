// Polizón por cuartos de punta a punta: una partida completa con el mínimo (5) y el máximo (10) de celulares.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, letraMinima, mismaBarra, mismaRespuesta, mismaTarjeta, openGame, openHost, playerName, setMode, shot, startGame } from './helpers.ts'

const status = (p: Page) => p.getByTestId('pz-estado')
const PLAYING = 'Haz tus tareas en silencio'
const VOTING = 'A votar: ¿quién es el polizón?'

/** Lee el rol manteniendo presionada la tarjeta. */
async function readRole(p: Page): Promise<string> {
  const card = p.getByTestId('pz-rol')
  await card.dispatchEvent('pointerdown')
  const text = (await card.textContent()) ?? ''
  await card.dispatchEvent('pointerup')
  return text
}

async function setup(browser: Browser, info: TestInfo, n: number, prefix: string) {
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const phones: Page[] = []
  for (let i = 0; i < n; i++) phones.push(await joinPhone(browser, host, info.project.use, playerName(`${prefix}${i}`, info)))
  const names = phones.map((_, i) => playerName(`${prefix}${i}`, info))
  const game = await openGame(host, 'Polizón por cuartos')
  await game.getByLabel('Tiempo de discusión').selectOption({ label: '60 segundos' })
  await startGame(host, 'Polizón por cuartos')
  for (const p of [...phones, host]) await expect(status(p)).toHaveText(PLAYING)
  await phones[0]!.getByRole('button', { name: 'Ayuda de esta fase' }).click()
  await shot(phones[0]!, 'ayuda', info)
  await phones[0]!.getByRole('button', { name: 'Entendido' }).click()
  const roles = await Promise.all(phones.map(readRole))
  const impostors = roles.flatMap((r, i) => (r.includes('¡Eres polizón!') ? [i] : []))
  return { host, phones, names, roles, impostors }
}

async function goTo(p: Page, room: string) {
  await p.getByTestId('pz-salidas').getByRole('button', { name: room, exact: true }).click()
  await expect(p.getByTestId('pz-cuarto').getByRole('heading')).toHaveText(`Estás en: ${room}`)
}

/** Los vivos votan: la tripulación por `target` y los polizones saltan. El último voto cierra la votación. */
async function vote(phones: Page[], names: string[], voters: number[], impostors: number[], target: number) {
  for (const p of phones) await expect(status(p)).toHaveText(VOTING, { timeout: 75_000 })
  for (const [k, i] of voters.entries()) {
    const p = phones[i]!
    if (impostors.includes(i)) await p.getByRole('button', { name: 'Saltar voto' }).click()
    else await p.getByTestId('pz-votar').getByRole('button', { name: names[target] }).click()
    if (k < voters.length - 1) await expect(p.getByText(/^Votaste:/)).toBeVisible()
  }
}

test.afterEach(closeContexts)

test('pantalla chica (375 × 667, como un iPhone SE): la barra de acciones y lo que sale de ella se ven sin desplazarse (A-14)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(150_000)
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const chica = { ...info.project.use, viewport: { width: 375, height: 667 } }
  const phones: Page[] = []
  for (let i = 0; i < 5; i++) phones.push(await joinPhone(browser, host, chica, playerName(`V${i}`, info)))
  await startGame(host, 'Polizón por cuartos')
  for (const p of phones) await expect(status(p)).toHaveText(PLAYING)
  const p = phones[0]!
  // La animación de entrada mueve todo unos píxeles: se espera a que termine.
  const dentro = async (testId: string) => {
    await expect(async () => {
      const c = (await p.getByTestId(testId).boundingBox())!
      expect(c.y, `${testId} empieza dentro de la pantalla`).toBeGreaterThanOrEqual(0)
      expect(c.y + c.height, `${testId} termina dentro de la pantalla`).toBeLessThanOrEqual(667)
    }).toPass({ timeout: 3000 })
  }
  await dentro('pz-acciones')
  // Las salidas (abajo del mapa) se ven completas por encima de la barra.
  const salidas = (await p.getByTestId('pz-salidas').boundingBox())!
  const barra = (await p.getByTestId('pz-acciones').boundingBox())!
  expect(salidas.y, 'las salidas empiezan dentro de la pantalla').toBeGreaterThanOrEqual(0)
  expect(salidas.y + salidas.height, 'la barra no tapa las salidas').toBeLessThanOrEqual(barra.y)
  expect(await p.evaluate(() => window.scrollY), 'sin desplazarse').toBe(0)
  await p.getByTestId('pz-sabotear-boton').click()
  await dentro('pz-respuesta')
  expect(await p.evaluate(() => window.scrollY), 'sin desplazarse').toBe(0)
  await clearRoom(host)
})

test('pantalla chica (375 × 667): las salidas no tapan el mapa y la votación cabe con letra legible (A-48, A-49)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(150_000)
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const chica = { ...info.project.use, viewport: { width: 375, height: 667 } }
  const phones: Page[] = []
  // Con 10 jugadores la votación muestra nueve botones: también deben caber sin desplazarse (A-48).
  for (let i = 0; i < 10; i++) phones.push(await joinPhone(browser, host, chica, playerName(`S${i}`, info)))
  const game = await openGame(host, 'Polizón por cuartos')
  await game.getByLabel('Tiempo de discusión').selectOption({ label: '60 segundos' })
  await startGame(host, 'Polizón por cuartos')
  for (const p of phones) await expect(status(p)).toHaveText(PLAYING)
  const p = phones[0]!
  // Etiqueta del celular en GUIA-VISUAL.md: 13 px.
  const legible = async (selector: string) => {
    const l = (await letraMinima(p, selector))!
    expect.soft(l.px, `letra de ${l.px.toFixed(1)} px en ${selector}: «${l.texto}»`).toBeGreaterThanOrEqual(13)
  }

  // A-49: la franja de salidas no pisa ningún cuarto que se vea, no se corta y usa los mismos nombres que el mapa.
  const revisarMapa = async (cuarto: string) => {
    await p.waitForTimeout(400)
    const mapa = await p.evaluate(() => {
      const franja = document.querySelector('[data-testid=pz-salidas]')!
      const s = franja.getBoundingClientRect()
      const svg = document.querySelector('[data-testid=pz-cuarto] .pz-escuela')!
      const v = svg.getBoundingClientRect()
      const tapados = [...svg.querySelectorAll('.pz-cuarto')].flatMap((g) => {
        const r = g.querySelector('rect')!.getBoundingClientRect()
        const x0 = Math.max(r.left, v.left, s.left)
        const x1 = Math.min(r.right, v.right, s.right)
        const y0 = Math.max(r.top, v.top, s.top)
        const y1 = Math.min(r.bottom, v.bottom, s.bottom)
        return x1 > x0 + 1 && y1 > y0 + 1 ? [g.querySelector('text')!.textContent!] : []
      })
      return {
        tapados,
        cortada: franja.scrollWidth > franja.clientWidth + 1 || s.right > innerWidth + 1 || s.left < -1,
        botones: [...franja.querySelectorAll('button')].map((b) => b.textContent!.replace('🔒', '').trim()).sort(),
        etiquetas: [...svg.querySelectorAll('.pz-cuarto.vecino text')].map((t) => t.textContent!).sort(),
      }
    })
    expect.soft(mapa.tapados, `en ${cuarto}, las salidas tapan cuartos del mapa`).toEqual([])
    expect.soft(mapa.cortada, `en ${cuarto}, las salidas se cortan`).toBe(false)
    expect.soft(mapa.botones, `en ${cuarto}, los botones dicen lo mismo que el mapa`).toEqual(mapa.etiquetas)
    await legible('[data-testid=pz-cuarto]')
  }
  await revisarMapa('Cafetería')
  await goTo(p, 'Biblioteca')
  await revisarMapa('Biblioteca')
  await goTo(p, 'Cafetería')
  await goTo(p, 'Patio')
  await revisarMapa('Patio')

  // A-48: en la votación, los nombres de la mesa se leen y todo cabe sin desplazarse: «Saltar voto», lo último, a la vista.
  const emergencia = phones[1]!.getByRole('button', { name: 'Reunión de emergencia' })
  await expect(emergencia).toBeEnabled({ timeout: 25_000 })
  await emergencia.click()
  await expect(status(p)).toHaveText(VOTING, { timeout: 75_000 })
  await p.waitForTimeout(400)
  await legible('.pz-reunion')
  const voto = await p.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => x.textContent!.trim() === 'Saltar voto')!
    const r = b.getBoundingClientRect()
    const encima = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return { abajo: r.bottom, libre: !!encima && b.contains(encima), scroll: scrollY }
  })
  expect.soft(voto.abajo, '«Saltar voto» termina dentro de la pantalla').toBeLessThanOrEqual(667)
  expect.soft(voto.libre, 'nada tapa «Saltar voto»').toBe(true)
  expect.soft(voto.scroll, 'sin desplazarse').toBe(0)
  await clearRoom(host)
})

test('apagón: el celular del polizón se ve igual de oscuro que el de la tripulación (A-08)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(150_000)
  const { host, phones, impostors } = await setup(browser, info, 5, 'W')
  const imp = impostors[0]!
  const crew = (imp + 1) % 5
  // A los 30 s el polizón puede sabotear: apaga las luces desde su hoja.
  await expect
    .poll(
      async () => {
        await phones[imp]!.getByTestId('pz-sabotear-boton').click()
        const luces = phones[imp]!.getByTestId('pz-sabotear').getByRole('button', { name: '💡 Luces' })
        await phones[imp]!.waitForTimeout(200)
        if (await luces.isVisible()) {
          await luces.click()
          return true
        }
        await phones[imp]!.getByTestId('pz-respuesta').getByRole('button', { name: 'Cerrar' }).click()
        await phones[imp]!.waitForTimeout(1000)
        return false
      },
      { timeout: 45_000, intervals: [0] },
    )
    .toBe(true)
  // Los dos ven el mapa igual de oscuro, el cuarto con la misma oscuridad y el mismo texto, sin nombres.
  for (const p of [phones[crew]!, phones[imp]!]) {
    await expect(p.getByTestId('pz-sabotaje')).toBeVisible()
    const cuarto = p.getByTestId('pz-cuarto')
    await expect(cuarto.locator('.pz-escuela.apagado')).toHaveCount(1)
    await expect(cuarto.locator('.pz-oscuridad')).toHaveCount(1)
    await expect(cuarto.getByText(/^Apagón: hay \d+ contigo, pero no ves quiénes\.$/)).toBeVisible()
    // Solo tu propio nombre («Tú») en la escena del cuarto.
    await expect(cuarto.locator('.pz-escena .pz-av-nombre')).toHaveCount(1)
  }
  await clearRoom(host)
})

test('si se pierde el envío de «terminar tarea», el celular lo vuelve a mandar sin salir del cuarto (A-45)', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(150_000)
  const { host, phones } = await setup(browser, info, 5, 'T')
  // Una tarea con reto sencillo cerca de la cafetería: regar plantas ahí mismo o sacar copias a uno o dos cuartos.
  const rutas: Record<string, string[]> = {
    'Regar plantas · Cafetería': [],
    'Sacar copias · Biblioteca': ['Biblioteca'],
    'Sacar copias · Dirección': ['Biblioteca', 'Dirección'],
  }
  let p: Page | undefined
  let tarea = ''
  for (const ph of phones) {
    const textos = await ph.getByTestId('pz-tareas').locator('li > span').allTextContents()
    tarea = Object.keys(rutas).find((k) => textos.some((x) => x.trim() === k)) ?? ''
    if (tarea) {
      p = ph
      break
    }
  }
  expect(p, 'algún celular tiene una de las tres tareas').toBeDefined()
  const fila = p!.getByTestId('pz-tareas').locator('li').filter({ hasText: tarea })

  // El primer «terminar tarea» se pierde camino al servidor: el celular espera 5 s y queda «Sin conexión».
  let perdidos = 0
  await p!.routeWebSocket(/socket\.io/, (ws) => {
    const servidor = ws.connectToServer()
    ws.onMessage((m) => {
      if (perdidos === 0 && Buffer.from(m).includes('finishTask')) return void perdidos++
      servidor.send(m)
    })
  })
  await p!.reload()
  await expect(status(p!)).toHaveText(PLAYING)

  for (const cuarto of rutas[tarea]!) await goTo(p!, cuarto)
  await fila.getByRole('button', { name: 'Hacer' }).click()
  const reto = p!.getByTestId('pz-reto')
  await expect(reto).toBeVisible()
  if (tarea.startsWith('Regar')) {
    for (let i = 0; i < 3; i++) {
      const m = (await reto.locator(`[data-maceta="${i}"] rect`).first().boundingBox())!
      await p!.mouse.move(m.x + m.width / 2, m.y + m.height / 2)
      await p!.mouse.down()
      await p!.waitForTimeout(1600)
      await p!.mouse.up()
    }
  } else {
    for (let i = 0; i < 4; i++) {
      await reto.locator('[data-boton="copiar"]').click()
      await reto.locator('[data-hoja]').click()
    }
  }
  // Pasa la duración mínima, se pierde el primer envío y el siguiente pulso lo reintenta.
  await expect.poll(() => perdidos, { timeout: 30_000 }).toBe(1)
  await expect(fila).toHaveClass(/done/, { timeout: 15_000 })
  await expect(reto).toBeHidden()
  await clearRoom(host)
})

test('5 celulares: moverse, eliminar a solas, fantasma, reporte, votación y revancha', async ({ browser }, info) => {
  test.setTimeout(180_000)
  const { host, phones, names, roles, impostors } = await setup(browser, info, 5, 'Z')
  expect(impostors).toHaveLength(1)
  const imp = impostors[0]!
  const victim = (imp + 1) % 5
  const reporter = (imp + 2) % 5
  expect(roles[victim]).toContain('Eres tripulante')
  await shot(host, 'polizon-host-juego', info)
  await mismaBarra(phones[victim]!, phones[imp]!)
  // Al empezar: lo que sale al tocar Eliminar, Sabotear y Ducto, y la tarjeta de rol, miden lo mismo (A-01, M-09).
  for (const boton of ['pz-eliminar', 'pz-sabotear-boton', 'pz-ducto']) await mismaRespuesta(phones[victim]!, phones[imp]!, boton)
  await mismaTarjeta(phones[victim]!, phones[imp]!, 'pz-rol')
  await shot(phones[victim]!, 'polizon-celular', info)

  // Silencio: mientras se juega no hay chat ni reacciones.
  await phones[victim]!.getByRole('button', { name: /^Chat/ }).click()
  const sheet = phones[victim]!.getByRole('dialog', { name: 'Chat' })
  await expect(sheet.getByText('Silencio: mientras se juega no hay chat', { exact: false })).toBeVisible()
  await expect(sheet.getByLabel('Escribe un mensaje')).toHaveCount(0)
  await expect(sheet.getByRole('button', { name: '🤔' })).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Cerrar' }).click()

  // El polizón y su víctima se van solos al patio; cada quien ve solo su cuarto.
  await goTo(phones[imp]!, 'Patio')
  await goTo(phones[victim]!, 'Patio')
  await expect(phones[victim]!.getByTestId('pz-cuarto')).toContainText(names[imp]!)
  await expect(phones[reporter]!.getByTestId('pz-cuarto')).not.toContainText(names[imp]!)
  // A solas con su víctima: la barra y lo que sale al tocar Eliminar se ven igual que en el tripulante (A-01).
  await mismaBarra(phones[victim]!, phones[imp]!)
  await mismaRespuesta(phones[victim]!, phones[imp]!, 'pz-eliminar')
  // La pantalla principal muestra el mapa, pero nunca a nadie en él.
  const mapa = host.getByTestId('pz-mapa')
  await expect(mapa).toBeVisible()
  await expect(mapa.locator('.pz-av')).toHaveCount(0)
  for (const n of names) await expect(mapa).not.toContainText(n)
  await shot(phones[imp]!, 'polizon-polizon', info)

  // A los 25 s puede eliminar: Eliminar abre su hoja, con la espera adentro hasta entonces. La pantalla principal
  // no se entera hasta la reunión.
  await phones[imp]!.getByTestId('pz-eliminar').click()
  const eliminarA = phones[imp]!.getByTestId('pz-respuesta').getByRole('button', { name: `Eliminar a ${names[victim]}` })
  await expect(eliminarA).toBeVisible({ timeout: 40_000 })
  await eliminarA.click()
  await expect(phones[victim]!.getByText('Eres fantasma', { exact: true })).toBeVisible()
  await expect(host.locator('.pz-dead')).toHaveCount(0)
  await expect(status(host)).toHaveText(PLAYING)
  await shot(phones[victim]!, 'polizon-fantasma', info)
  await phones[victim]!.getByRole('button', { name: /^Chat/ }).click()
  await expect(phones[victim]!.getByRole('tab', { name: 'Fantasmas' })).toBeVisible()
  await phones[victim]!.getByRole('dialog', { name: 'Chat' }).getByRole('button', { name: 'Cerrar' }).click()
  // Pasados los 30 s el polizón ya puede sabotear: su barra y su respuesta siguen igual que las de un tripulante.
  await mismaBarra(phones[reporter]!, phones[imp]!)
  await mismaRespuesta(phones[reporter]!, phones[imp]!, 'pz-sabotear-boton')

  // Alguien encuentra el cuerpo y lo reporta: todos a la reunión.
  await goTo(phones[reporter]!, 'Patio')
  await expect(phones[reporter]!.getByTestId('pz-cuarto')).toContainText(`Hay un cuerpo: ${names[victim]}`)
  await phones[reporter]!.getByRole('button', { name: 'Reportar cuerpo' }).click()
  for (const p of [...phones, host]) await expect(status(p)).toHaveText(`${names[reporter]} encontró el cuerpo de ${names[victim]}`)
  await expect(host.locator('.pz-dead')).toHaveCount(1)
  await phones[reporter]!.getByRole('button', { name: /^Chat/ }).click()
  await expect(phones[reporter]!.getByRole('dialog', { name: 'Chat' }).getByLabel('Escribe un mensaje')).toBeVisible()
  await phones[reporter]!.getByRole('dialog', { name: 'Chat' }).getByRole('button', { name: 'Cerrar' }).click()
  await shot(host, 'polizon-host-reunion', info)
  await shot(phones[reporter]!, 'polizon-reunion', info)

  const alive = [0, 1, 2, 3, 4].filter((i) => i !== victim)
  await expect(status(phones[0]!)).toHaveText(VOTING, { timeout: 75_000 })
  await shot(phones[reporter]!, 'polizon-votar', info)
  await expect(phones[victim]!.getByText('Los fantasmas no votan.')).toBeVisible()
  await vote(phones, names, alive, impostors, imp)

  for (const p of [...phones, host]) await expect(status(p)).toHaveText('Ganó la tripulación · ya no quedan polizones')
  await expect(host.getByTestId('pz-resultado')).toContainText(names[imp]!)
  await shot(host, 'polizon-host-resultado', info)
  await shot(phones[reporter]!, 'polizon-resultado', info)

  for (const p of phones) await p.getByRole('button', { name: 'Revancha' }).click()
  for (const p of phones) await expect(status(p)).toHaveText(PLAYING)
  await clearRoom(host)
})

test('10 celulares: dos polizones y dos reuniones de emergencia', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 5')
  test.setTimeout(360_000)
  const { host, phones, names, roles, impostors } = await setup(browser, info, 10, 'Y')
  expect(impostors).toHaveLength(2)
  // La pantalla principal a 1920 × 1080 con 10 jugadores: todo cabe, nada se corta abajo (A-15).
  await host.setViewportSize({ width: 1920, height: 1080 })
  const cabe = async (fase: string) => {
    await host.waitForTimeout(400)
    const alto = await host.evaluate(() => document.scrollingElement!.scrollHeight)
    expect(alto, `la pantalla principal mide ${alto} px de alto en ${fase}`).toBeLessThanOrEqual(1080)
    const ultimo = (await host.locator('.pz-public .public-players li').last().boundingBox())!
    expect(ultimo.y + ultimo.height, `el último jugador se ve completo en ${fase}`).toBeLessThanOrEqual(1080)
  }
  await cabe('el juego')
  const [a, b] = impostors as [number, number]
  // Los polizones se conocen.
  expect(roles[a]).toContain(names[b]!)
  expect(roles[b]).toContain(names[a]!)
  const crew = phones.map((_, i) => i).filter((i) => !impostors.includes(i))
  const all = phones.map((_, i) => i)

  // Primera reunión: a los 15 s se habilita el botón de emergencia de la cafetería.
  const emergency = (i: number) => phones[i]!.getByRole('button', { name: 'Reunión de emergencia' })
  await expect(emergency(crew[0]!)).toBeEnabled({ timeout: 25_000 })
  await emergency(crew[0]!).click()
  for (const p of [...phones, host]) await expect(status(p)).toHaveText(`${names[crew[0]!]} llamó a reunión de emergencia`)
  await cabe('la reunión')
  for (const p of phones) await expect(status(p)).toHaveText(VOTING, { timeout: 75_000 })
  await cabe('la votación')
  await vote(phones, names, all, impostors, a)
  await expect(status(host)).toHaveText(`Expulsaron a ${names[a]}: era polizón`)
  await cabe('el resultado')

  // A los 8 s se sigue jugando; el expulsado es fantasma y ya no vota.
  for (const p of phones) await expect(status(p)).toHaveText(PLAYING, { timeout: 15_000 })
  await expect(emergency(crew[1]!)).toBeEnabled({ timeout: 25_000 })
  await emergency(crew[1]!).click()
  await vote(
    phones,
    names,
    all.filter((i) => i !== a),
    impostors,
    b,
  )
  for (const p of [...phones, host]) await expect(status(p)).toHaveText('Ganó la tripulación · ya no quedan polizones')
  await clearRoom(host)
})
