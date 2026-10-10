// Ayudantes compartidos por las pruebas de punta a punta.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, type Browser, type Page, type TestInfo } from '@playwright/test'

export async function openHost(browser: Browser, info?: TestInfo): Promise<Page> {
  const viewport = info && isCaptureRun(info) ? { width: 1920, height: 1080 } : { width: 1440, height: 900 }
  const ctx = await browser.newContext({ viewport })
  const host = await ctx.newPage()
  await host.goto('/host')
  await expect(host.getByTestId('codigo-sala')).toHaveText(/^[A-Z]{4}$/)
  return host
}

export async function setMode(host: Page, label: 'Pantalla principal' | 'Cada celular') {
  const radio = host.getByRole('radio', { name: label })
  await radio.click()
  await expect(radio).toHaveAttribute('aria-checked', 'true')
}

/** Un celular entra, el anfitrión lo acepta y (si se pide) marca «Listo». */
export async function joinPhone(browser: Browser, host: Page, opts: object, name: string, ready = true): Promise<Page> {
  const ctx = await browser.newContext(opts)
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
