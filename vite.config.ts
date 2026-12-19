/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// base './' membuat hasil build dapat dibuka dari subfolder (GitHub Pages) maupun root (Vercel/Netlify).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  worker: { format: 'es' },
  // Recharts membuat bundle utama ±760 kB (±225 kB gzip); wajar untuk aplikasi analisis lokal.
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
    environment: 'node',
    testTimeout: 30000,
  },
});
