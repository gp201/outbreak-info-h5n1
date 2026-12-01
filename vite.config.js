import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Without it the API client falls back to https://api.outbreak.info (SARS-CoV-2), so refuse to build or serve.
  if (!loadEnv(mode, __dirname).VITE_API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not set. Set it to the Muninn server root.')
  }
  return {
    plugins: [vue()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
  }
})
