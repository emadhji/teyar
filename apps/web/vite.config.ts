import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, '../..', 'PORT')
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: { router: ['react-router-dom'], queries: ['@tanstack/react-query'] },
        },
      },
    },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { proxy: { '/api': { target: 'http://127.0.0.1:' + (PORT || 3100) } } },
  }
})
