import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import frameCheck from './api/frame-check.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'frame-check-api',
      configureServer(server) {
        server.middlewares.use('/api/frame-check', frameCheck)
      },
    },
  ],
})
