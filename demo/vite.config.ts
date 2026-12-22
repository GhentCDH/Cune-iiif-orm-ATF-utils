import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Demo app for local development (`pnpm dev`). It is not part of the package.
// Loads its data from ../public/data (tablets.json there is gitignored).
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: fileURLToPath(new URL('../public', import.meta.url)),
  base: './',
  plugins: [vue()],
})
