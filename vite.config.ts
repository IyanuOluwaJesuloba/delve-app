import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(),],
  build: {
    // Increase or adjust the chunk size warning limit (in kB)
    // Set to a higher value to reduce noise from large vendor chunks
    chunkSizeWarningLimit: 2000,
  },
})
