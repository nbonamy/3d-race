import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: { exclude: ['three'] },
  resolve: { dedupe: ['three'] },
  server: { fs: { allow: ['.', '../3d/engine'] } },
})
