import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the frontend (port 5173) forwards /api and /uploads to the backend (port 5000),
// so the browser sees ONE origin and cookies just work.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:5000', '/uploads': 'http://localhost:5000' },
  },
});
