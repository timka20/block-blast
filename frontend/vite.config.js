import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/tetris',
  server: {
    port: 45445,
    host: '0.0.0.0'
  },
  preview: {
    port: 45445,
    host: '0.0.0.0',
    allowedHosts: ['timka20.ru', '.timka20.ru', 'localhost']
  }
})
