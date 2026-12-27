import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import frameCheck from './api/frame-check.js'
import chat from './api/chat.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  process.env.GEMINI_API_KEY ||= env.GEMINI_API_KEY || env.VITE_GEMINI_API_KEY || ''

  return {
    plugins: [
      react(),
      {
        name: 'portfolio-api',
        configureServer(server) {
          server.middlewares.use('/api/frame-check', frameCheck)
          server.middlewares.use('/api/chat', chat)
        },
      },
    ],
  }
})
