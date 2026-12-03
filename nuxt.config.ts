import { lucideLocalCollection } from './app/utils/lucide-collection'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  modules: [
    '@nuxt/ui'
  ],
  ui: {
    fonts: false
  },
  fonts: {
    enabled: false
  },
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    classSuffix: ''
  },
  icon: {
    customCollections: [lucideLocalCollection as any],
    clientBundle: {
      scan: true,
      includeCustomCollections: true
    }
  },
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: 'KristaTech MESCAL Studio — L-1 On-Chain Akıllı Kontrat Kontrol & Tasarım Merkezi',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'color-scheme', content: 'light dark' },
        {
          name: 'description',
          content: 'KristaTech Core L-1 MESCAL Akıllı Sözleşme Stüdyosu: On-Chain kontrat sorgulama, No-Code 20+ kurumsal şablon sihirbazı, CScript/Taproot (P2TR) derleyici ve harcama (unlock) kontrol merkezi.'
        }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg?v=2' },
        { rel: 'alternate icon', type: 'image/x-icon', href: '/favicon.ico?v=2' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+JP:wght@400;500;600;700&family=Noto+Sans+KR:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'
        }
      ],
      script: [
        {
          innerHTML: `{try{const cs=localStorage.getItem("color-scheme");if(cs){const m=document.querySelector('meta[name="color-scheme"]');if(m)m.content=cs;}}catch{}}`
        }
      ]
    }
  },
  runtimeConfig: {
    kristaRpcHost: '127.0.0.1',
    kristaRpcPort: '',
    kristaRpcUser: '',
    kristaRpcPassword: '',
    kristaMainnetRpcHost: '',
    kristaMainnetRpcPort: '',
    kristaMainnetRpcUser: '',
    kristaMainnetRpcPassword: '',
    allowRpcBroadcast: false
  },
  routeRules: {
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
      }
    }
  },
  nitro: {
    esbuild: {
      options: {
        target: 'es2022'
      }
    }
  }
})
