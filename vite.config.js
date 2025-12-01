import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,      // force Vite to use 3000
    strictPort: true // don't switch to another random port
  }
});
