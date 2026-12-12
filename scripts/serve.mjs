// Serves the assembled dist/ on http://127.0.0.1:4173 with no dependencies, to check the one site offline.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' }
const port = Number(process.env.PORT ?? 4173)

createServer((req, res) => {
  // URLs use forward slashes even when the preview is running on Windows.
  let url, path
  try {
    url = new URL(req.url, 'http://127.0.0.1')
    path = posix.normalize(decodeURIComponent(url.pathname).replaceAll('\\', '/'))
  } catch {
    return res.writeHead(400).end('Invalid URL')
  }
  let file = join(dist, path)
  if (!file.startsWith(dist)) return res.writeHead(403).end()
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      const location = path.split('/').map(encodeURIComponent).join('/') + '/' + url.search
      return res.writeHead(308, { Location: location }).end()
    }
    file = join(file, 'index.html')
  }
  if (!existsSync(file)) return res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found')
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
}).listen(port, '127.0.0.1', () => console.log(`ECHO site on http://127.0.0.1:${port}/`))
