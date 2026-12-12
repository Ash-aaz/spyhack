import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Only the same-origin review endpoint receives an optional model request.
const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
  "img-src data:",
  "connect-src 'self'", "form-action 'none'", "base-uri 'none'", "object-src 'none'",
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
