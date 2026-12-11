import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // /api ile başlayan istekler Java backend'e yönlendirilir. Tarayıcı açısından istek aynı
    // origin'e (localhost:3000) gider; backend adresi kodda sabit yazılmaz.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
})
