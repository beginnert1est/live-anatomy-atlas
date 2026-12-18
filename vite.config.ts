import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  // Production & preview builds target https://musi.live/live-anatomy-atlas/ (override via VITE_BASE_PATH)
  base: process.env.VITE_BASE_PATH ?? (mode === 'development' ? '/' : '/live-anatomy-atlas/'),
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
}));
