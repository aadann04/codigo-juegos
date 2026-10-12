// Chat de punta a punta: Sala y Partida, enlaces rechazados, reacciones en la pantalla principal y moderación.
import { expect, test, type Page } from '@playwright/test'
import { clearRoom, closeContexts, joinPhone, openHost, playerName, setMode, shot, startGame, openConsole } from './helpers.ts'

test.afterEach(closeContexts)

const chatButton = (p: Page) => p.getByRole('button', { name: /^Chat/ })
const sheet = (p: Page) => p.getByRole('dialog', { name: 'Chat' })
const log = (p: Page) => sheet(p).getByRole('log')

async function say(p: Page, text: string) {
  await sheet(p).getByLabel('Escribe un mensaje').fill(text)
  await sheet(p).getByRole('button', { name: 'Enviar' }).click()
}

async function chatMode(host: Page, label: 'Activado' | 'Solo reacciones' | 'Apagado') {
  const radio = host.getByRole('radiogroup', { name: 'Chat de la sala' }).getByRole('radio', { name: label })
  await radio.click()
  await expect(radio).toHaveAttribute('aria-checked', 'true')
}

test('Sala y Partida, reacciones en la pantalla principal y moderación del anfitrión', async ({ browser }, info) => {
  const host = await openHost(browser, info)
  await setMode(host, 'Pantalla principal')
  await chatMode(host, 'Activado')
  const [na, nb] = [playerName('Nico', info), playerName('Olga', info)]
  const a = await joinPhone(browser, host, info.project.use, na)
  const b = await joinPhone(browser, host, info.project.use, nb)
  const tag = info.project.name

  // Sala: el mensaje de Nico le llega a Olga como nuevo.
  await chatButton(a).click()
  await say(a, `hola desde ${tag}`)
  await expect(log(a)).toContainText(`hola desde ${tag}`)
  await shot(a, 'chat-sala', info)
  await expect(b.getByRole('button', { name: /^Chat, \d+ mensajes nuevos$/ })).toBeVisible()
  await shot(b, 'sala-con-chat', info)
  await chatButton(b).click()
  await expect(log(b)).toContainText(`${na} hola desde ${tag}`)
  await expect(b.getByRole('button', { name: 'Chat', exact: true })).toBeAttached() // abrir el chat borra el contador

  // El texto llega tal como se escribió; los enlaces se rechazan.
  await say(b, `no manches, wey ${tag}`)
  await expect(log(a)).toContainText(`no manches, wey ${tag}`)
  await say(b, 'entra a www.algo.com')
  await expect(sheet(b).getByText('No se pueden mandar enlaces')).toBeVisible()
  await expect(sheet(b).getByLabel('Escribe un mensaje')).toHaveValue('entra a www.algo.com')

  // Reacciones: se ven en la pantalla principal con el nombre de quien reaccionó.
  await sheet(b).getByRole('button', { name: '👏' }).click()
  await sheet(b).getByRole('button', { name: '¡Bien jugado!' }).click()
  await expect(host.locator('.reaction-bubble', { hasText: '👏' })).toContainText(nb)
  await expect(host.locator('.reaction-bubble', { hasText: '¡Bien jugado!' })).toBeVisible()
  await shot(host, 'chat-reacciones-principal', info)
  await sheet(b).getByRole('button', { name: 'Cerrar' }).click()
  await sheet(a).getByRole('button', { name: 'Cerrar' }).click()

  // Partida: los jugadores escriben en Partida; la Sala sigue a un toque.
  await startGame(host, 'Cuatro en línea')
  await expect(a.getByTestId('c4-estado')).toBeVisible()
  await chatButton(a).click()
  await expect(sheet(a).getByRole('tab', { name: 'Partida' })).toHaveAttribute('aria-selected', 'true')
  await say(a, `buena suerte ${tag}`)
  await openConsole(host)
  await expect(host.locator('.console-chat')).toContainText(`Partida · ${na} buena suerte ${tag}`)
  await shot(a, 'chat-partida', info)
  await sheet(a).getByRole('tab', { name: 'Sala' }).click()
  await expect(log(a)).toContainText(`hola desde ${tag}`)
  await sheet(a).getByRole('tab', { name: 'Partida' }).click()

  // Silenciar: Nico ya no puede escribir hasta que se lo quiten.
  const rowA = host.locator('.device-list li', { hasText: na })
  await rowA.getByRole('button', { name: 'Silenciar' }).click()
  await expect(sheet(a).getByText('El anfitrión te silenció en el chat.')).toBeVisible()
  await rowA.getByRole('button', { name: 'Quitar silencio' }).click()
  await expect(sheet(a).getByLabel('Escribe un mensaje')).toBeVisible()

  // Borrar un mensaje desde la consola: desaparece en los celulares.
  await host.getByRole('button', { name: `Borrar el mensaje de ${na}` }).last().click()
  await expect(log(a)).not.toContainText(`buena suerte ${tag}`)

  // Solo reacciones y apagado.
  await chatButton(b).click()
  await chatMode(host, 'Solo reacciones')
  await expect(sheet(b).getByText('El anfitrión dejó solo reacciones.')).toBeVisible()
  await expect(sheet(b).getByRole('button', { name: '😂' })).toBeVisible()
  await shot(b, 'chat-solo-reacciones', info)
  await chatMode(host, 'Apagado')
  await expect(sheet(b)).toBeHidden()
  await expect(chatButton(b)).toBeHidden()
  await chatMode(host, 'Activado')
  await expect(chatButton(b)).toBeVisible()

  await clearRoom(host)
})
