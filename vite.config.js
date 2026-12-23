import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import offline from './scripts/offline-plugin.mjs'

export default defineConfig({
  plugins: [react(), offline()],
  base: '/build-it-yourself-app/',
  build: {
    rollupOptions: {
      // Landingpage (index.html, Startseite) und App (app.html) als getrennte Einstiege
      input: {
        main: resolve(__dirname, 'index.html'),
        app: resolve(__dirname, 'app.html'),
      },
    },
  },
})
