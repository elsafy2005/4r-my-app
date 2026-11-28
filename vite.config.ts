import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // تخزين الأيقونات الأساسية فقط مسبقاً لتسريع فتح الموقع على الموبايل
      includeAssets: [
        'apple-touch-icon.png',
        'icon.svg',
        'pwa-192x192.png',
        'pwa-512x512.png'
      ],
      manifest: {
        id: '/',
        name: '4R — متجر إكسسوارات وشحن ألعاب',
        short_name: '4R',
        description: 'متجر 4R لبيع إكسسوارات الموبايل وشحن الألعاب',
        theme_color: '#0A101F',
        background_color: '#0A101F',
        display: 'standalone',
        orientation: 'portrait-primary',
        dir: 'rtl',
        lang: 'ar',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        // تخزين ملفات الكود الأساسية فقط مسبقاً وعدم حجز الشبكة بالصور الضخمة
        globPatterns: ['**/*.{js,css,html,ico,svg}'],
        navigateFallback: '/index.html',
        // استثناء مسارات مصادقة Firebase و Google لمنع ضياع الجلسة عند العودة من تسجيل الدخول
        navigateFallbackDenylist: [/^\/__\/auth/, /^\/api/],
        runtimeCaching: [
          {
            // تخزين الصور والخطوط عند الحاجة فقط (CacheFirst) بدلاً من تحميلها كلها وقت الفتح
            urlPattern: /\.(?:png|jpg|jpeg|svg|webp|ttf|woff|woff2)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'assets-runtime-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          }
        ]
      },
      devOptions: {
        enabled: false
      }
    })
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false
  }
});