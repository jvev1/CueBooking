import legacy from '@vitejs/plugin-legacy';
import vue from '@vitejs/plugin-vue';
import path from 'path';
import { defineConfig } from 'vitest/config';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue(), legacy()],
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
