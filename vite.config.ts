import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  base: '/MealPlan/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png', 'recipes.json'],
      manifest: {
        name: 'MealPlan',
        short_name: 'MealPlan',
        description: 'Household recipe book and weekly dinner planner',
        theme_color: '#2f5d50',
        background_color: '#f7f1e8',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/MealPlan/',
        scope: '/MealPlan/',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Photos are included so the whole app works with no internet.
        globPatterns: ['**/*.{js,css,html,ico,svg,png,jpg,webp,json,woff2}'],
        // Older chimichurri photos no recipe uses.
        globIgnores: [
          '**/chimichurri-chicken-thighs.jpg',
          '**/juicy-skillet-chimichurri-*.jpg',
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})


