import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: { exclude: ['three'] },
  resolve: { dedupe: ['three'] },
  server: { proxy: { '/3d-games/api': 'http://127.0.0.1:8787' }, fs: { allow: ['.', '../3d/engine'] } },
})
