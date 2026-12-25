import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['logo-masjid.jpg', 'favicon-32.png', 'masjid-siang.webp', 'masjid-malam.webp'],
      manifest: {
        name: 'Minbar',
        short_name: 'Minbar',
        description: 'Pentadbiran Biro Pendidikan Masjid',
        theme_color: '#07609a',
        background_color: '#07609a',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/ikon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/ikon-192-bulat.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/ikon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/ikon-512-bulat.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
