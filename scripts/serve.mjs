// Lokaler Testserver, der das Verhalten von Vercel (cleanUrls, trailingSlash: false) nachbildet.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const BASE = '/demo/klassesachsen'
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' }

export function start(port = 4173) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x')
    let p = decodeURIComponent(url.pathname)
    const headers = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-cache' }
    if (p === BASE + '/' || p === BASE + '/index.html') {
      res.writeHead(308, { Location: BASE, ...headers })
      return res.end()
    }
    let file
    if (p === BASE) file = path.join(dist, 'index.html')
    else if (p.startsWith(BASE + '/')) file = path.join(dist, p.slice(BASE.length + 1))
    if (!file || !file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      return res.end('404')
    }
    if (p.endsWith('/sw.js')) headers['Service-Worker-Allowed'] = BASE
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...headers })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 4173)
  await start(port)
  console.log(`http://localhost:${port}${BASE}`)
}
