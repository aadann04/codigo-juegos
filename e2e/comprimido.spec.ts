// A-39: el celular baja la interfaz comprimida, como la mide `pnpm build` (antes bajaba 636 KB en vez de unos 227).
import { expect, test } from '@playwright/test'

test('la página y su JavaScript llegan comprimidos (A-39)', async ({ request }, info) => {
  test.skip(info.project.name.startsWith('cap-'), 'Sin capturas')
  const pagina = await request.get('/play', { headers: { 'accept-encoding': 'br, gzip' } })
  expect(pagina.status()).toBe(200)
  expect(pagina.headers()['content-encoding']).toBe('br')
  const js = /src="(\/assets\/[^"]+\.js)"/.exec(await pagina.text())![1]!
  // Un navegador sin brotli recibe gzip.
  const conGzip = await request.get(js, { headers: { 'accept-encoding': 'gzip' } })
  expect(conGzip.headers()['content-encoding']).toBe('gzip')
  // Y sin compresión, el original.
  const sinNada = await request.get(js, { headers: { 'accept-encoding': 'identity' } })
  expect(sinNada.headers()['content-encoding']).toBeUndefined()
})
