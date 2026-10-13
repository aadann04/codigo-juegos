// Impostor de punta a punta: una partida completa con el mínimo (3) y el máximo (12) de celulares.
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, mismaTarjeta, openGame, openHost, playerName, setMode, shot, startGame } from './helpers.ts'

const status = (p: Page) => p.getByTestId('imp-estado')

/** Lee la tarjeta secreta manteniéndola presionada. */
async function readCard(p: Page): Promise<string> {
  const card = p.getByTestId('imp-tarjeta')
  await card.dispatchEvent('pointerdown')
  const text = (await card.textContent()) ?? ''
  await card.dispatchEvent('pointerup')
  return text
}

async function setup(browser: Browser, info: TestInfo, n: number, variant: 'Lugar' | 'Palabra', prefix: string) {
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  const phones: Page[] = []
  for (let i = 0; i < n; i++) phones.push(await joinPhone(browser, host, info.project.use, playerName(`${prefix}${i}`, info)))
  const game = await openGame(host, 'Impostor')
  await game.getByLabel('Variante').selectOption({ label: variant })
  await startGame(host, 'Impostor')
  for (const p of phones) await expect(status(p)).toBeVisible()
  return { host, phones }
}

/** Encuentra al impostor y lo que saben los inocentes, leyendo cada tarjeta. */
async function cards(phones: Page[]) {
  const texts = await Promise.all(phones.map(readCard))
  const impostor = texts.findIndex((t) => t.includes('¡Eres el impostor!'))
  expect(impostor).toBeGreaterThanOrEqual(0)
  return { impostor, texts }
}

/** Todos votan por el impostor; el impostor vota por el siguiente. */
async function everyoneVotes(phones: Page[], names: string[], impostor: number) {
  for (let i = 0; i < phones.length; i++) {
    const target = i === impostor ? (impostor + 1) % phones.length : impostor
    await phones[i]!.getByTestId('imp-votar').getByRole('button', { name: names[target] }).click()
    // El último voto cierra la votación al instante.
    if (i < phones.length - 1) await expect(phones[i]!.getByText(/^Votaste por/)).toBeVisible()
  }
}

/** Los botones fijos (Votar ya y Detener y adivinar), con su texto y su clase. */
const botonesFijos = (p: Page) => p.locator('.imp-phone .row .btn').evaluateAll((bs) => bs.map((b) => `${b.className}|${b.textContent}`))

/**
 * De reojo, el celular del impostor se ve igual que el de un inocente (A-02, M-09): los mismos botones, la misma
 * hoja al tocar «Detener y adivinar» (sin detener nada) y la tarjeta del mismo tamaño mientras se sostiene.
 */
async function mismoDeReojo(inocente: Page, impostor: Page) {
  expect(await botonesFijos(impostor)).toEqual(await botonesFijos(inocente))
  await mismaTarjeta(inocente, impostor, 'imp-tarjeta')
  const cajas = []
  for (const p of [inocente, impostor]) {
    await p.getByTestId('imp-detener').click()
    const hoja = p.getByTestId('imp-detener-hoja')
    await expect(hoja).toBeVisible()
    const c = (await hoja.boundingBox())!
    cajas.push({ w: Math.round(c.width), h: Math.round(c.height) })
  }
  expect(cajas[1]).toEqual(cajas[0])
  await expect(inocente.getByTestId('imp-detener-hoja')).toContainText('Solo el impostor puede detener el reloj.')
  await inocente.getByTestId('imp-detener-hoja').getByRole('button', { name: 'Cerrar' }).click()
  await impostor.getByTestId('imp-detener-hoja').getByRole('button', { name: 'Cancelar' }).click()
  for (const p of [inocente, impostor]) await expect(p.getByTestId('imp-detener-hoja')).toHaveCount(0)
}

test.afterEach(closeContexts)

test('3 celulares, variante Lugar: preguntas, votación, adivinanza y resultado', async ({ browser }, info) => {
  test.setTimeout(120_000)
  const { host, phones } = await setup(browser, info, 3, 'Lugar', 'L')
  const names = phones.map((_, i) => playerName(`L${i}`, info))
  // Al empezar, el mismo aviso en todos los celulares: que no se bloqueen solos (M-14).
  for (const p of phones) await expect(p.getByTestId('aviso-bloqueo')).toHaveText('Pon tu celular en "Nunca bloquear" mientras juegas.')
  await shot(host, 'impostor-host-platica', info)

  const { impostor, texts } = await cards(phones)
  const innocent = (impostor + 1) % 3
  const place = /El lugar es(.+?)Tu papel/.exec(texts[innocent]!)?.[1]?.trim()
  expect(place).toBeTruthy()
  const card = phones[innocent]!.getByTestId('imp-tarjeta')
  await card.dispatchEvent('pointerdown')
  await shot(phones[innocent]!, 'impostor-tarjeta', info)
  await card.dispatchEvent('pointerup')
  await mismoDeReojo(phones[innocent]!, phones[impostor]!)

  // Chat: mientras se juega no hay texto libre (nadie puede escribir el secreto), solo reacciones.
  await phones[innocent]!.getByRole('button', { name: /^Chat/ }).click()
  const chatSheet = phones[innocent]!.getByRole('dialog', { name: 'Chat' })
  await expect(chatSheet.getByText('En este juego solo hay reacciones mientras se juega.', { exact: false })).toBeVisible()
  await expect(chatSheet.getByLabel('Escribe un mensaje')).toHaveCount(0)
  await expect(chatSheet.getByRole('button', { name: '🤔' })).toBeVisible()
  await shot(phones[innocent]!, 'impostor-chat', info)
  await chatSheet.getByRole('button', { name: 'Cerrar' }).click()

  // Quien tiene el turno pregunta a alguien; la persona preguntada sigue.
  const speaker = (await Promise.all(phones.map(async (p) => (await status(p).textContent()) === '¡Te toca preguntar!'))).indexOf(true)
  expect(speaker).toBeGreaterThanOrEqual(0)
  await shot(phones[speaker]!, 'impostor-preguntar', info)
  const asked = (speaker + 1) % 3
  await phones[speaker]!.getByTestId('imp-preguntar').getByRole('button', { name: names[asked] }).click()
  await expect(status(phones[asked]!)).toHaveText('¡Te toca preguntar!')
  // No puede regresarle la pregunta a quien se la hizo.
  await expect(phones[asked]!.getByTestId('imp-preguntar').getByRole('button', { name: names[speaker] })).toHaveCount(0)

  // Más de la mitad pide votar.
  await phones[0]!.getByRole('button', { name: /^Votar ya/ }).click()
  await phones[1]!.getByRole('button', { name: /^Votar ya/ }).click()
  for (const p of phones) await expect(status(p)).toHaveText('A votar: ¿quién es el impostor?')
  await shot(phones[innocent]!, 'impostor-votar', info)
  await shot(host, 'impostor-host-votacion', info)
  await everyoneVotes(phones, names, impostor)

  // Lo atraparon: todavía puede adivinar. Elige un lugar equivocado.
  await expect(status(phones[impostor]!)).toHaveText('¡Adivina el secreto!')
  await shot(phones[impostor]!, 'impostor-adivinar', info)
  const wrong = phones[impostor]!.getByTestId('imp-opciones').getByRole('button').filter({ hasNotText: place! }).first()
  await wrong.click()

  for (const p of [...phones, host]) await expect(status(p)).toHaveText('Ganaron los inocentes')
  await expect(host.getByTestId('imp-resultado')).toContainText(`El lugar era ${place}.`)
  await expect(host.getByTestId('imp-resultado')).toContainText(names[impostor]!)
  await shot(phones[innocent]!, 'impostor-resultado', info)
  await shot(host, 'impostor-host-resultado', info)
  // Con el resultado, el chat se abre de nuevo.
  await phones[innocent]!.getByRole('button', { name: /^Chat/ }).click()
  await expect(phones[innocent]!.getByRole('dialog', { name: 'Chat' }).getByLabel('Escribe un mensaje')).toBeVisible()
  await phones[innocent]!.getByRole('dialog', { name: 'Chat' }).getByRole('button', { name: 'Cerrar' }).click()

  for (const p of phones) await p.getByRole('button', { name: 'Revancha' }).click()
  for (const p of phones) await expect(status(p)).not.toHaveText('Ganaron los inocentes')
  await clearRoom(host)
})

test('12 celulares, variante Palabra: pistas en orden y votación', async ({ browser }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Las capturas salen de la partida de 3')
  test.setTimeout(240_000)
  const { host, phones } = await setup(browser, info, 12, 'Palabra', 'P')
  const names = phones.map((_, i) => playerName(`P${i}`, info))
  const { impostor, texts } = await cards(phones)
  expect(texts.filter((t) => t.includes('¡Eres el impostor!'))).toHaveLength(1)

  // Las pistas van en orden de asientos: tres turnos seguidos.
  let speaker = (await Promise.all(phones.map(async (p) => (await status(p).textContent()) === '¡Te toca dar tu pista!'))).indexOf(true)
  expect(speaker).toBeGreaterThanOrEqual(0)
  for (let k = 0; k < 3; k++) {
    await phones[speaker]!.getByRole('button', { name: 'Ya di mi pista' }).click()
    speaker = (speaker + 1) % 12
    await expect(status(phones[speaker]!)).toHaveText('¡Te toca dar tu pista!')
    await expect(status(host)).toHaveText(`Pista de ${names[speaker]}`)
  }

  for (const p of phones.slice(0, 7)) await p.getByRole('button', { name: /^Votar ya/ }).click()
  for (const p of phones) await expect(status(p)).toHaveText('A votar: ¿quién es el impostor?')
  await everyoneVotes(phones, names, impostor)
  await expect(status(phones[impostor]!)).toHaveText('¡Adivina el secreto!')
  await phones[impostor]!.getByTestId('imp-opciones').getByRole('button').first().click()
  await expect(status(host)).toHaveText(/^Gan(ó el impostor|aron los inocentes)$/)
  await clearRoom(host)
})
