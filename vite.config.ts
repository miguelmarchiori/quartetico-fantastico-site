import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  // o three.js (robô 3D) é carregado à parte, depois do texto da hero
  build: { chunkSizeWarningLimit: 600 },
});
