import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: { exclude: ['three'] },
  resolve: { dedupe: ['three'] },
  server: {
    proxy: { '/api': { target: 'http://127.0.0.1:8787', ws: true } },
    fs: { allow: ['.', '../3d/engine'] },
  },
})
