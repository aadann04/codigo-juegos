import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  resolve: { dedupe: ['react', 'react-dom'] },
  // Con `pnpm dev`, /@fs/ no entrega la base, los reportes ni la carpeta portátil de Windows a la red local (A-57).
  // Las primeras cuatro son las que Vite niega por omisión; `deny` las reemplaza.
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/reportes/**', '**/.portable/**', '*.db', '*.db-*'] } },
  // Source maps «ocultos»: el servidor los usa para traducir las pilas de errores de los celulares; el navegador no los pide.
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', sourcemap: 'hidden' },
})
