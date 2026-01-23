import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 4444,
    open: true,
    allowedHosts: ["wreck.survivors.se"]
  }
})
