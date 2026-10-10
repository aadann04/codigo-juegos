// Pruebas de punta a punta: una pestaña de anfitrión y celulares emulados contra un servidor real.
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

const PORT = 8091

export default defineConfig({
  testDir: 'e2e',
  // Todas las pruebas comparten un servidor y una sala, así que van una a la vez.
  workers: 1,
  fullyParallel: false,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: 'node apps/server/src/index.ts',
    url: `http://localhost:${PORT}/play`,
    reuseExistingServer: false,
    env: { PORT: String(PORT), RECREO_DB: join(tmpdir(), `recreo-e2e-${Date.now()}.db`), RECREO_REPORTES: join(tmpdir(), `recreo-e2e-reportes-${Date.now()}`) },
  },
  projects: [
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
    // `pnpm capturas`: las mismas pruebas, guardando capturas de cada pantalla en capturas/<proyecto>/.
    { name: 'cap-iphone-se', use: { ...devices['iPhone SE (3rd gen)'] } },
    { name: 'cap-iphone-grande', use: { ...devices['iPhone 17 Pro Max'] } },
    { name: 'cap-pixel', use: { ...devices['Pixel 7'] } },
  ],
})
