import { resolve } from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'

// Library build. The demo app has its own config in demo/vite.config.ts.
// Based on the create-vue scaffold. Not kept from it:
// - the `@` alias: consumers compile src/ directly and resolve `@` to their own src/,
//   so library code must use relative imports.
// - vite-plugin-vue-devtools: only useful for the demo.
// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    dts({
      tsconfigPath: './tsconfig.app.json',
      include: ['src'],
      exclude: ['src/**/__tests__'],
      entryRoot: 'src',
    }),
  ],
  build: {
    // public/ holds demo data (including the protected tablets.json): never ship it.
    copyPublicDir: false,
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: 'cune-iiif-orm-atf-utils',
      cssFileName: 'style',
    },
    rollupOptions: {
      external: ['vue', 'tokenizr'],
    },
  },
})
