import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
        'offline.html',
        'icons/icon-192x192.png',
        'icons/icon-512x512.png',
        'icons/maskable-icon-512x512.png',
        'wallpapers/sunset-dreams.jpg',
        'wallpapers/rainy-tokyo.jpg',
        'wallpapers/midnight-galaxy.jpg',
        'wallpapers/winter-cabin.jpg',
        'illustrations/journal-calm.jpg',
        'illustrations/journal-reflective.jpg',
        'illustrations/journal-energized.jpg',
      ],
      manifest: {
        name: 'Bloom — Personal Productivity Companion',
        short_name: 'Bloom',
        description:
          'Small steps. Meaningful growth. Your anime-inspired productivity companion, planner, and private journal.',
        theme_color: '#762BEE',
        background_color: '#160D30',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/icons/maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache core app shell assets cleanly; lazy-load & cache /assets/ room art on demand
        globPatterns: ['**/*.{js,css,html,svg,ico,woff2}', 'icons/*.png', 'wallpapers/*.jpg', 'illustrations/*.jpg'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/auth\/v1\//, /^\/rest\//, /^\/offline\.html$/],
        runtimeCaching: [
          {
            // Never cache Supabase API, auth endpoints, or private user data
            urlPattern: ({ url }) =>
              url.hostname.endsWith('.supabase.co') ||
              url.pathname.startsWith('/auth/v1/') ||
              url.pathname.startsWith('/rest/') ||
              url.pathname.startsWith('/api/'),
            handler: 'NetworkOnly',
          },
          {
            // Lazy cache optimized interactive room assets once visited
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'bloom-room-assets',
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 30 * 24 * 60 * 60,
              },
            },
          },
          {
            // Cache static Google Fonts stylesheets & font files safely
            urlPattern: ({ url }) =>
              url.origin === 'https://fonts.googleapis.com' ||
              url.origin === 'https://fonts.gstatic.com',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'bloom-static-fonts',
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
            if (id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('@supabase')) return 'vendor-supabase';
            if (id.includes('react-router-dom') || id.includes('react-dom')) return 'vendor-react';
          }
          return undefined;
        },
      },
    },
  },
});
