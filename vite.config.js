import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/build-it-yourself-app/',
  build: {
    rollupOptions: {
      // App (index.html) und die Test-Landingpage (landing.html) als getrennte Einstiege
      input: {
        main: resolve(__dirname, 'index.html'),
        landing: resolve(__dirname, 'landing.html'),
      },
    },
  },
})
