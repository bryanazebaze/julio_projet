import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Wall Deco Admin',
        short_name: 'DecoAdmin',
        description: 'Gestion de stock et ventes',
        theme_color: '#1e293b',
        icons: [
          {
            src: 'pwa-192x192.png', // On les ajoutera plus tard
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})