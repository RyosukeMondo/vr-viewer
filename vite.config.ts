import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import path from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['three', 'react', 'react-dom'],
    alias: {
      three: path.resolve(__dirname, 'node_modules/three'),
      'three-stdlib': path.resolve(__dirname, 'node_modules/three-stdlib'),
    },
  },
  optimizeDeps: {
    include: ['three', 'three-stdlib'],
    dedupe: ['three'],
  },
})
