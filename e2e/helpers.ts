// Ayudantes compartidos por las pruebas de punta a punta.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Browser, type BrowserContext, type Page, type TestInfo } from '@playwright/test'

/** Contextos abiertos por los ayudantes; `closeContexts()` los cierra al terminar cada prueba (WebKit se cae si se acumulan). */
const contexts: BrowserContext[] = []

export async function closeContexts({ browser }: { browser: Browser }): Promise<void> {
  contexts.splice(0)
  // Todos los del navegador, también los que las pruebas abren por su cuenta.
  await Promise.all(browser.contexts().map((c) => c.close().catch(() => {})))
  const salieron = fuera.splice(0)
  expect(salieron, 'peticiones a otra dirección que no es el servidor').toEqual([])
}

/** Peticiones que intentaron salir del servidor (se juega con un router sin internet). */
const fuera: string[] = []

/** true si la dirección es del propio servidor (o no sale a la red: data:, blob:, about:). */
export function esDelServidor(url: string, base: string): boolean {
  const u = new URL(url)
  if (u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'about:') return true
  return u.host === new URL(base).host
}

/**
 * Como en el router portátil: cualquier petición a otra dirección se corta y queda anotada; `closeContexts()`
 * hace fallar la prueba si hubo alguna. También vigila los WebSocket.
 */
export async function sinInternet(ctx: BrowserContext, base: string): Promise<void> {
  const anota = (url: string) => {
    if (!esDelServidor(url, base)) fuera.push(url)
  }
  ctx.on('request', (r) => anota(r.url()))
  ctx.on('page', (p) => p.on('websocket', (ws) => anota(ws.url())))
  await ctx.route((url) => !esDelServidor(url.href, base), (route) => route.abort('internetdisconnected'))
}

const BASE = 'http://localhost:8091'

/** Abre la consola si está plegada (se pliega sola durante la partida). */
export async function openConsole(host: Page): Promise<void> {
  const abrir = host.getByRole('button', { name: 'Abrir la consola (Esc)' })
  if (await abrir.isVisible()) await abrir.click()
  await expect(host.getByRole('heading', { name: 'Consola' })).toBeVisible()
}

export async function openHost(browser: Browser, info?: TestInfo, path = '/host'): Promise<Page> {
  const viewport = info && isCaptureRun(info) ? { width: 1920, height: 1080 } : { width: 1440, height: 900 }
  const ctx = await browser.newContext({ viewport })
  contexts.push(ctx)
  await sinInternet(ctx, BASE)
  const host = await ctx.newPage()
  await host.goto(path)
  // Si una prueba anterior falló a media partida, la partida sigue abierta: se termina.
  const end = host.getByRole('button', { name: 'Terminar partida' })
  await expect(host.getByRole('heading', { name: 'Consola' }).or(host.getByRole('button', { name: 'Abrir la consola (Esc)' }))).toBeVisible()
  await openConsole(host)
  if (await end.isVisible()) await end.click()
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  return host
}

/** Abre la tarjeta de un juego en la pantalla para escoger juegos y la devuelve (con sus ajustes e «Iniciar»). */
export async function openGame(host: Page, nombre: string) {
  // Por el nombre exacto: «Polizón» no debe tomar la tarjeta de «Polizón por cuartos».
  const card = host.locator('.game-list li').filter({ has: host.locator('.juego-nombre').getByText(nombre, { exact: true }) })
  const abrir = card.locator('.juego-tarjeta')
  if ((await abrir.getAttribute('aria-expanded')) !== 'true') await abrir.click()
  return card
}

/** Abre la tarjeta del juego y toca «Iniciar». */
export async function startGame(host: Page, nombre: string): Promise<void> {
  const card = await openGame(host, nombre)
  await card.getByRole('button', { name: `Iniciar ${nombre}` }).click()
}

export async function setMode(host: Page, label: 'Pantalla principal' | 'Cada celular') {
  await openConsole(host)
  const radio = host.getByRole('radio', { name: label })
  await radio.click()
  await expect(radio).toHaveAttribute('aria-checked', 'true')
}

/** Un celular entra, el anfitrión lo acepta y (si se pide) marca «Listo». */
export async function joinPhone(browser: Browser, host: Page, opts: object, name: string, ready = true): Promise<Page> {
  const ctx = await browser.newContext(opts)
  contexts.push(ctx)
  await sinInternet(ctx, BASE)
  const page = await ctx.newPage()
  await page.goto('/play')
  await page.getByLabel('Tu nombre').fill(name)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await host.locator('.request', { hasText: name }).getByRole('button', { name: 'Aceptar', exact: true }).click()
  if (ready) {
    await page.getByRole('button', { name: 'Listo', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Ya no estoy listo' })).toBeVisible()
  } else {
    await expect(page.getByRole('button', { name: 'Listo', exact: true })).toBeVisible()
  }
  return page
}

/** Etiqueta corta del proyecto para que los nombres no choquen entre proyectos (comparten servidor). */
export const tagOf = (projectName: string) =>
  ({ android: 'and', iphone: 'iph', 'cap-iphone-se': 'se', 'cap-iphone-grande': 'gr', 'cap-pixel': 'px' })[projectName] ?? projectName.slice(-3)

/** Proyectos de `pnpm capturas`: guardan una imagen de cada pantalla. */
export const isCaptureRun = (info: TestInfo) => info.project.name.startsWith('cap-')

/**
 * Revisa la accesibilidad de la pantalla con axe (sin problemas graves ni críticos) y, en `pnpm capturas`,
 * guarda la captura en capturas/<proyecto>/<nombre>.png. La pantalla principal se guarda a 1920 × 1080.
 */
export async function shot(page: Page, name: string, info: TestInfo): Promise<void> {
  await page.waitForTimeout(350) // transiciones de 300 ms
  // WebKit sin pantalla deja detenidas a medias las animaciones de entrada: se llevan a su estado final (las infinitas no).
  await page.evaluate(() => {
    for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish()
  })
  // En WebKit, axe a veces pierde la página en su primer intento; se reintenta una vez.
  const results = await new AxeBuilder({ page }).analyze().catch(async () => {
    await page.waitForTimeout(500)
    return new AxeBuilder({ page }).analyze()
  })
  const serious = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  expect(serious.map((v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`), `axe en «${name}»`).toEqual([])
  if (isCaptureRun(info)) await page.screenshot({ path: `capturas/${info.project.name}/${name}.png`, fullPage: false })
}

/** Nombre único por proyecto y repetición (los proyectos comparten servidor y sala). Máximo 16 caracteres. */
export function playerName(base: string, info: TestInfo): string {
  const rep = info.repeatEachIndex + info.retry * 10
  return `${base} ${tagOf(info.project.name)}${rep ? rep : ''}`.slice(0, 16)
}

/** Saca de la sala a todos los jugadores (las pruebas comparten sala; los muchos celulares estorban a las siguientes). */
export async function clearRoom(host: Page): Promise<void> {
  await openConsole(host)
  const end = host.getByRole('button', { name: 'Terminar partida' })
  if (await end.isVisible()) await end.click()
  // Bloquear y no expulsar: un expulsado vuelve a pedir permiso y su tarjeta se queda en la pantalla.
  const kick = host.locator('.device-list').getByRole('button', { name: 'Bloquear' })
  while ((await kick.count()) > 0) {
    const before = await kick.count()
    await kick.first().click()
    await expect(kick).toHaveCount(before - 1)
  }
}

/** Botones que solo usa el polizón: se ven iguales en todos los celulares todo el tiempo (A-01). */
const DEL_POLIZON = ['pz-eliminar', 'pz-sabotear-boton', 'pz-ducto']

/**
 * Botones de la barra de acciones de Polizón: cuántos, cuáles, dónde (relativo a la barra), su tamaño y su clase;
 * en los del polizón, además, si están desactivados, su opacidad y si tienen anillo de espera. Usar, Reportar y
 * Reunión dependen de dónde está cada quien (una tarea, un cuerpo, el botón), no del rol.
 */
async function barraDe(p: Page) {
  const barra = p.getByTestId('pz-acciones')
  await expect(barra).toBeVisible()
  const caja = (await barra.boundingBox())!
  const botones = barra.locator('button')
  // Redondeo sin -0 (toEqual distingue -0 de 0).
  const px = (n: number) => Math.round(n) + 0
  const out: { id: string | null; clase: string | null; x: number; y: number; w: number; h: number; estado?: { desactivado: boolean; opacidad: string; anillo: number } }[] = []
  for (let i = 0; i < (await botones.count()); i++) {
    const b = botones.nth(i)
    const c = (await b.boundingBox())!
    const id = await b.getAttribute('data-testid')
    const estado = DEL_POLIZON.includes(id ?? '')
      ? { desactivado: await b.isDisabled(), opacidad: await b.evaluate((el) => getComputedStyle(el).opacity), anillo: await b.locator('.pzr-redondo-anillo').count() }
      : undefined
    out.push({ id, clase: await b.getAttribute('class'), x: px(c.x - caja.x), y: px(c.y - caja.y), w: px(c.width), h: px(c.height), ...(estado ? { estado } : {}) })
  }
  return { ancho: Math.round(caja.width), alto: Math.round(caja.height), botones: out }
}

/**
 * El rol no se nota de reojo: la barra del tripulante y la del polizón tienen los mismos botones en el mismo
 * lugar, y Eliminar, Sabotear y Ducto en el mismo estado (activos, misma opacidad, sin anillo).
 */
export async function mismaBarra(tripulante: Page, polizon: Page): Promise<void> {
  const a = await barraDe(tripulante)
  const b = await barraDe(polizon)
  expect(a.botones).toHaveLength(6)
  for (const x of a.botones.filter((x) => x.estado)) expect(x.estado, `${x.id} del tripulante`).toEqual({ desactivado: false, opacidad: '1', anillo: 0 })
  expect(b, 'la barra del polizón difiere de la del tripulante').toEqual(a)
}

/**
 * Lo que sale al tocar `boton` (Eliminar, Sabotear o Ducto) mide lo mismo en los dos celulares. Solo se usa
 * cuando el polizón no actuaría al tocar (en tiempo real, Eliminar y Ducto actúan directo si puede). Cierra la hoja.
 */
export async function mismaRespuesta(tripulante: Page, polizon: Page, boton: string): Promise<void> {
  const cajas = []
  for (const p of [tripulante, polizon]) {
    await p.getByTestId(boton).click()
    const hoja = p.getByTestId('pz-respuesta')
    await expect(hoja).toBeVisible()
    const c = (await hoja.boundingBox())!
    cajas.push({ w: Math.round(c.width), h: Math.round(c.height) })
  }
  expect(cajas[1], `la respuesta de ${boton} del polizón mide distinto que la del tripulante`).toEqual(cajas[0])
  await expect(tripulante.getByTestId('pz-respuesta')).toContainText('Aquí no hay nada que hacer.')
  for (const p of [tripulante, polizon]) {
    await p.getByTestId('pz-respuesta').getByRole('button', { name: 'Cerrar' }).click()
    await expect(p.getByTestId('pz-respuesta')).toHaveCount(0)
  }
}

/** La tarjeta secreta, mientras se sostiene, mide lo mismo en los dos celulares (M-09). */
export async function mismaTarjeta(a: Page, b: Page, testId: string): Promise<void> {
  const cajas = []
  for (const p of [a, b]) {
    const card = p.getByTestId(testId)
    await card.dispatchEvent('pointerdown')
    const contenido = card.locator('.hold-flotante, .hold-giro').first()
    await expect(contenido).toBeVisible()
    await p.waitForTimeout(300) // la tarjeta grande se voltea en 260 ms
    const c = (await contenido.boundingBox())!
    cajas.push({ w: Math.round(c.width), h: Math.round(c.height) })
    await card.dispatchEvent('pointerup')
  }
  expect(cajas[1], `la tarjeta de ${testId} mide distinto según el rol`).toEqual(cajas[0])
}

/** La letra más chica con texto propio dentro de `selector` (sin contar emojis solos), ya escalada en el SVG. */
export async function letraMinima(page: Page, selector: string): Promise<{ px: number; texto: string } | null> {
  return page.evaluate((selector) => {
    const raiz = document.querySelector(selector)
    if (!raiz) return null
    let chica = { px: Infinity, texto: '' }
    for (const el of raiz.querySelectorAll('*')) {
      const propio = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim())
      if (!propio) continue
      // Un emoji solo (el animal de un avatar) es un ícono, no texto que leer.
      if (/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+$/u.test(el.textContent!)) continue
      const caja = el.getBoundingClientRect()
      const cs = getComputedStyle(el)
      if (!caja.width || !caja.height || cs.visibility === 'hidden' || cs.display === 'none') continue
      let px = parseFloat(cs.fontSize)
      if (el instanceof SVGElement) {
        const m = (el as SVGGraphicsElement).getScreenCTM()
        if (m) px *= Math.hypot(m.a, m.b)
      }
      if (px < chica.px) chica = { px, texto: el.textContent!.trim().slice(0, 40) }
    }
    return chica
  }, selector)
}

/**
 * Criterio 4 del cierre de cada juego: la pantalla principal, a 1920 × 1080, muestra la vista del juego sin
 * desplazarse, ninguna letra de esa vista baja de 18 px (etiquetas) y el texto de estado no baja de 24 px. En el SVG
 * la letra se mide ya escalada a la pantalla.
 */
export async function cabePrincipal(host: Page, vista: string, estado: string): Promise<void> {
  await host.setViewportSize({ width: 1920, height: 1080 })
  await host.waitForTimeout(350)
  const chica = await letraMinima(host, vista)
  const medida = await host.evaluate(
    ({ vista, estado }) => {
      const raiz = document.querySelector(vista)
      if (!raiz) return null
      const e = document.querySelector(estado)
      const fondo = raiz.getBoundingClientRect().bottom
      return {
        estado: e ? parseFloat(getComputedStyle(e).fontSize) : 0,
        cabe: fondo <= innerHeight + 1 && document.scrollingElement!.scrollTop === 0,
      }
    },
    { vista, estado },
  )
  expect(medida, `no está ${vista}`).not.toBeNull()
  expect(medida!.cabe, `${vista} se sale de 1920 × 1080`).toBe(true)
  expect(chica!.px, `letra de ${chica!.px.toFixed(1)} px: «${chica!.texto}»`).toBeGreaterThanOrEqual(18)
  expect(medida!.estado, 'texto de estado').toBeGreaterThanOrEqual(24)
}

/** Lo que un dedo alcanza de una pieza: el lado del cuadro más grande que solo la toca a ella, y su centro. */
export interface ZonaTocable {
  id: string
  lado: number
  x: number
  y: number
}

/**
 * Para cada pieza `pieza` dentro de `raiz` (por ejemplo, las cartas de una mano en abanico, que se enciman): el cuadro
 * más grande de la pantalla donde un toque cae en ella y no en otra cosa (la carta de al lado, la barra de abajo).
 * Se revisa con `elementFromPoint` cada 2 px, así que cuenta los giros, lo que tapa y lo que queda fuera de la pantalla.
 */
export async function zonasTocables(page: Page, raiz: string, pieza: string): Promise<ZonaTocable[]> {
  return page.evaluate(
    ({ raiz, pieza }) => {
      const PASO = 2
      return [...document.querySelectorAll(`${raiz} ${pieza}`)].map((el, i) => {
        const r = el.getBoundingClientRect()
        const x0 = Math.max(0, r.left)
        const y0 = Math.max(0, r.top)
        const cols = Math.max(0, Math.floor((Math.min(innerWidth, r.right) - x0) / PASO))
        const filas = Math.max(0, Math.floor((Math.min(innerHeight, r.bottom) - y0) / PASO))
        // El cuadro más grande de puntos que caen en la pieza: cada casilla guarda el lado del cuadro que termina ahí.
        let mejor = { k: 0, f: 0, c: 0 }
        let arriba: number[] = new Array(cols).fill(0)
        for (let f = 0; f < filas; f++) {
          const fila: number[] = new Array(cols).fill(0)
          for (let c = 0; c < cols; c++) {
            const toca = document.elementFromPoint(x0 + c * PASO + 1, y0 + f * PASO + 1)?.closest(pieza) === el
            if (!toca) continue
            fila[c] = 1 + Math.min(arriba[c]!, fila[c - 1] ?? 0, arriba[c - 1] ?? 0)
            if (fila[c]! > mejor.k) mejor = { k: fila[c]!, f, c }
          }
          arriba = fila
        }
        // El cuadro va de la muestra (f - k + 1, c - k + 1) a la (f, c).
        const medio = (mejor.k - 1) / 2
        return { id: el.getAttribute('data-carta') ?? String(i), lado: Math.max(0, (mejor.k - 1) * PASO), x: x0 + (mejor.c - medio) * PASO + 1, y: y0 + (mejor.f - medio) * PASO + 1 }
      })
    },
    { raiz, pieza },
  )
}
