import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Deja el mapa de qué archivo compilado importa a cuál, para que `tools/peso.ts` mida lo que baja cada juego al entrar.
 *  Va fuera de dist (en node_modules/.peso), así el servidor nunca lo entrega. */
function grafoDeArchivos(): Plugin {
  return {
    name: 'recreo-grafo',
    apply: 'build',
    writeBundle(_, bundle) {
      const grafo: Record<string, { entrada: string | null; imports: string[]; dinamicos: string[]; extras: string[] }> = {}
      for (const [archivo, c] of Object.entries(bundle)) {
        if (c.type !== 'chunk') continue
        const meta = (c as { viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> } }).viteMetadata
        grafo[archivo] = { entrada: c.facadeModuleId, imports: c.imports, dinamicos: c.dynamicImports, extras: [...(meta?.importedCss ?? []), ...(meta?.importedAssets ?? [])] }
      }
      const dir = fileURLToPath(new URL('../../node_modules/.peso', import.meta.url))
      mkdirSync(dir, { recursive: true })
      writeFileSync(`${dir}/grafo.json`, JSON.stringify(grafo))
    },
  }
}

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), grafoDeArchivos()],
  resolve: { dedupe: ['react', 'react-dom'] },
  // Con `pnpm dev`, /@fs/ no entrega la base, los reportes ni la carpeta portátil de Windows a la red local (A-57).
  // Las primeras cuatro son las que Vite niega por omisión; `deny` las reemplaza.
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/reportes/**', '**/.portable/**', '*.db', '*.db-*'] } },
  // Source maps «ocultos»: el servidor los usa para traducir las pilas de errores de los celulares; el navegador no los pide.
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: 'hidden' },
})
