import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The only external frame is the fixed YouTube embed in EncoreDialog.
const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
  "img-src data:",
  "frame-src https://www.youtube.com/embed/dQw4w9WgXcQ",
  "connect-src 'none'", "form-action 'none'", "base-uri 'none'", "object-src 'none'",
].join('; ')

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'offline-desk-policy',
      apply: 'build',
      transformIndexHtml: {
        order: 'pre',
        handler: html => html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`),
      },
    },
  ],
})
