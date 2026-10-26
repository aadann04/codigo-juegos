// Sirve la interfaz web. En desarrollo, Vite corre como middleware dentro de Fastify (mismo puerto, sin proxy).
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { FastifyInstance } from 'fastify'

const webRoot = join(import.meta.dirname, '../../web')
/** La interfaz compilada. El paquete para Mac la lleva aparte del servidor y la indica con RECREO_WEB. */
export const webDist = process.env.RECREO_WEB || join(webRoot, 'dist')

function isAppPath(url: string | undefined): boolean {
  return !!url && !url.startsWith('/api/') && !url.startsWith('/socket.io/')
}

export async function registerWeb(app: FastifyInstance, dev: boolean): Promise<() => Promise<void>> {
  if (dev) {
    const { default: middie } = await import('@fastify/middie')
    const { createServer } = await import('vite')
    const vite = await createServer({
      configFile: join(webRoot, 'vite.config.ts'),
      appType: 'spa',
      server: { middlewareMode: true, hmr: { server: app.server } },
    })
    await app.register(middie)
    app.use((req, res, next) => (isAppPath(req.url) ? vite.middlewares(req, res, next) : next()))
    return () => vite.close()
  }

  const dist = webDist
  if (!existsSync(join(dist, 'index.html'))) {
    app.log.warn('No hay interfaz compilada; corre «pnpm build». Solo responde la API.')
    return async () => {}
  }
  const { default: fastifyStatic } = await import('@fastify/static')
  // Los source maps se quedan en el disco para traducir las pilas de errores; no se sirven. Lo de texto va comprimido
  // (`tools/comprimir.ts` deja el .br y el .gz al compilar), como lo mide `pnpm build` (A-39).
  await app.register(fastifyStatic, { root: dist, wildcard: false, preCompressed: true, allowedPath: (path) => !path.endsWith('.map') })
  // /host, /play y cualquier ruta de la app devuelven index.html; React Router decide qué mostrar.
  app.setNotFoundHandler((req, reply) => {
    // Las rutas de la app no tienen extensión; un archivo que no existe (o un .map) es 404, no la app.
    if (req.method === 'GET' && isAppPath(req.url) && !/\.\w+$/.test(req.url.split('?')[0] ?? '')) return reply.sendFile('index.html')
    return reply.code(404).send({ error: 'error.noEncontrado' })
  })
  return async () => {}
}
