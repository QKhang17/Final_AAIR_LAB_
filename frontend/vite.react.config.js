import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendDir = dirname(fileURLToPath(import.meta.url))

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, frontendDir, ['VITE_', 'AAIR_DEV_API_TARGET'])
  return {
    root: resolve(frontendDir, 'prototype'),
    envDir: frontendDir,
    plugins: [react()],
    server: {
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': {
          target: env.AAIR_DEV_API_TARGET || 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: resolve(frontendDir, 'dist-react'),
      emptyOutDir: true,
    },
  }
})
