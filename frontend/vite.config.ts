import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Port 3000 is allowed by the gateway CORS config and is the
// payment callback host used by payment-service.
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000 },
  build: { chunkSizeWarningLimit: 800 },
})
