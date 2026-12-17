import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
export default defineConfig({ plugins: [react()], build: { rollupOptions: { input: { main: resolve(process.cwd(), 'index.html'), admin: resolve(process.cwd(), 'admin.html'), privacy: resolve(process.cwd(), 'privacidad.html') } } }, server: { proxy: { '/api': 'http://127.0.0.1:4000' } } })
