import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { quizReviewPlugin } from './scripts/quizReviewPlugin';

export default defineConfig(({ mode }) => ({
  // Production & preview builds target https://musi.live/live-anatomy-atlas/ (override via VITE_BASE_PATH)
  base: process.env.VITE_BASE_PATH ?? (mode === 'development' ? '/' : '/live-anatomy-atlas/'),
  plugins: [react(), quizReviewPlugin()],
  build: {
    rollupOptions: {
      output: {
        // Libraries change far less often than the atlas, so returning visitors can keep them after an update.
        manualChunks(id) {
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
          // Shared helpers would otherwise land in the 3D file, and the page would have to wait for it
          if (/vite\/preload-helper|commonjsHelpers/.test(id)) return 'react';
          if (/\/node_modules\/(three|three-stdlib|@react-three|react-reconciler)\//.test(id)) return 'three';
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
}));
