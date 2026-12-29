import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' — GitHub Pages-ийн дэд хаяг болон Vercel дээр аль алинд нь ажиллана
export default defineConfig({
  base: './',
  plugins: [react()],
})
