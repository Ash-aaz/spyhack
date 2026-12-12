import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the built app also opens from a file or any sub-path.
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
