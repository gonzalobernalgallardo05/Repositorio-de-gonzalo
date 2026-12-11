import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Genera los iconos PWA (192, 512, maskable, apple-touch, favicon.ico) a partir de public/logo.svg.
// Uso: npm run icons
export default defineConfig({
  preset: minimal2023Preset,
  images: ['public/logo.svg'],
})
