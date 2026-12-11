import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindPostcss from '@tailwindcss/postcss';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:5075', changeOrigin: true },
      '/health': { target: 'http://127.0.0.1:5075', changeOrigin: true },
      '/uploads': { target: 'http://127.0.0.1:5075', changeOrigin: true },
    },
  },
  css: {
    postcss: {
      plugins: [tailwindPostcss()],
    },
  },
});
