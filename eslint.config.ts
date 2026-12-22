// Flat config from the create-vue scaffold, without its optional oxlint integration
// (same as Cune-iiif-orm-viewer).
import { globalIgnores } from 'eslint/config'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  // `_prev/` holds parked, untracked experiments that are not part of the package.
  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**', '_prev/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },
)
