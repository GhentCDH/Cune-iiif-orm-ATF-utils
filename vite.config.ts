import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Based on the create-vue scaffold. Not kept from it:
// - the `@` alias: consumers compile src/ directly and resolve `@` to their own src/,
//   so library code must use relative imports.
// - vite-plugin-vue-devtools: not needed for this small demo app.
// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
})
