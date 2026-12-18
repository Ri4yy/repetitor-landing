import { defineConfig } from 'vite'
import { resolve } from 'node:path'
import tailwind from '@tailwindcss/postcss'

export default defineConfig({
  resolve: {
    alias: {
      '@': resolve('demo/generated'),
      'next/link': resolve('demo/DocumentLink.tsx'),
      'next/dynamic': resolve('demo/lazy.tsx'),
      'demo-chat': resolve('demo/chat.ts')
    }
  },
  css: { postcss: { plugins: [tailwind()] } },
  build: {
    rollupOptions: {
      input: { landing: resolve('index.html'), demo: resolve('demo/index.html') }
    }
  }
})
