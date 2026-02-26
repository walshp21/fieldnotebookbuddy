import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',

      // Static assets to include in the precache alongside build outputs
      includeAssets: ['apple-touch-icon.png'],

      manifest: {
        name: 'Field Notebook Buddy',
        short_name: 'Field Notes',
        description: 'Field notebook for geologists — localities, photos, and notes, offline.',
        theme_color: '#3A6B4F',
        background_color: '#F7F6F3',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },

      workbox: {
        // Precache all JS, CSS, HTML, images, and fonts
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],

        // Serve index.html for any navigation request that doesn't match a
        // cached asset — required for React Router (client-side routing) to
        // work offline without a 404 on deep links.
        navigateFallback: 'index.html',

        // Don't apply the fallback to API calls (future-proofing)
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
