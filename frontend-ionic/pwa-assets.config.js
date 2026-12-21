import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Genera los iconos de la PWA a partir de public/icon.svg (npm run generar-iconos).
// Los iconos maskable y el de iOS llevan un margen, que se rellena con el azul del icono.
const fondo = '#0054e9';

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: fondo, fit: 'contain' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: fondo, fit: 'contain' } },
  },
  images: ['public/icon.svg'],
});
