
import { defineConfig } from 'vite';

export default defineConfig({
  define: {
    // ใช้คำสั่งนี้เพื่อให้ Vite ดึงค่าจาก Environment Variables ของ Hosting มาใช้ในโค้ดได้
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY || '')
  },
  server: {
    port: 3000
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
