import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 4444,
    open: true,
    allowedHosts: ["wreck.survivors.se"]
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core
          'vendor-react': ['react', 'react-dom'],
          // Icons
          'vendor-icons': ['lucide-react'],
          // Markdown editor (heavy)
          'vendor-markdown': ['@uiw/react-md-editor']
        }
      }
    },
    // Increase chunk size warning limit slightly
    chunkSizeWarningLimit: 600
  }
})
