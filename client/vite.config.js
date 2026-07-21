import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The exercise requires the page to be served from http://localhost:1234.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 1234,
    strictPort: true,
  },
  preview: {
    port: 1234,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: true,
  },
});
