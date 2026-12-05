/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Ruta base en producción. En GitHub Pages la app vive en /AG-Trainer/.
// Se puede cambiar con la variable VITE_BASE (p. ej. "/" en otro hosting).
const productionBase = process.env.VITE_BASE ?? '/AG-Trainer/'

export default defineConfig(({ command }) => ({
  base: command === 'build' ? productionBase : '/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      manifest: {
        name: 'AG Trainer 360°',
        short_name: 'AG Trainer',
        description: 'Evaluación, prescripción y seguimiento del entrenamiento de tus clientes.',
        lang: 'es-CO',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0b1220',
        theme_color: '#0b1220',
        categories: ['health', 'fitness', 'productivity'],
        icons: [{ src: 'app-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
}))
