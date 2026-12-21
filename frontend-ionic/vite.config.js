import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    legacy(),
    VitePWA({
      // Service worker propio (src/sw.js): precaché de la it15 y notificaciones push de la it17
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      // La app nueva se descarga sola y se usa la siguiente vez que se abre
      registerType: 'autoUpdate',
      // El registro se hace a mano en main.js: en la app nativa de Capacitor no se registra
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon.png', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'CueBooking',
        short_name: 'CueBooking',
        description: 'Reserva de DJs para eventos',
        lang: 'es',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        theme_color: '#0054e9',
        background_color: '#ffffff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      injectManifest: {
        // Solo los archivos de la app. Los chunks de plugin-legacy no hacen falta con service worker
        globPatterns: ['**/*.{js,css,html,png,svg,ico}'],
        globIgnores: ['**/*-legacy-*.js', '**/polyfills-legacy-*.js'],
        // Sin runtimeCaching: las peticiones a Supabase siempre van a la red
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // Capa de servicios de la práctica 1 (carpeta src de la raíz del repositorio)
      '@backend': path.resolve(import.meta.dirname, '../src'),
    },
    // Los archivos del backend importan @supabase/supabase-js: así se usa la copia
    // instalada en frontend-ionic y no hace falta node_modules en la raíz para el frontend
    dedupe: ['@supabase/supabase-js'],
  },
  server: {
    // Permite que el servidor de desarrollo sirva los archivos de ../src
    fs: { allow: ['..'] },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // Playwright e2e specs live in tests/e2e.
    include: ['tests/unit/**/*.spec.js'],
    setupFiles: ['./tests/setup.js'],
  },
});
