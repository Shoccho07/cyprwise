/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    manifest: true,
    // The polyfill uses fetch, which the security policy blocks on purpose.
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    // Keep the SSR entry's filename fixed. Without this, some build
    // environments hash it (entry-server-XXXXXXXX.js) instead of
    // writing entry-server.js, which breaks scripts/prerender.mjs.
    rollupOptions: isSsrBuild
      ? { output: { entryFileNames: 'entry-server.js' } }
      : undefined,
  },
  test: {
    include: ['src/tests/**/*.test.ts'],
    environment: 'node',
  },
}))
