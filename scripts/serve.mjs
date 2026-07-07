// Tiny static file server for smoke-testing the built editor page.
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))
const root = resolve(__dirname, '..', 'dist')
const PORT = 8799

/** @type {Record<string, string>} */
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.map': 'application/json',
}

const server = http.createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent(req.url?.split('?')[0] ?? '/')
    if (urlPath === '/') urlPath = '/src/editor/editor.html'
    const filePath = join(root, urlPath)
    if (!filePath.startsWith(root) || !existsSync(filePath)) {
      res.writeHead(404).end('Not found: ' + urlPath)
      return
    }
    const body = await readFile(filePath)
    res.writeHead(200, { 'Content-Type': mime[extname(filePath)] ?? 'application/octet-stream' })
    res.end(body)
  } catch (e) {
    res.writeHead(500).end(String(e))
  }
})

server.listen(PORT, () => {
  console.log(`serving ${root} at http://localhost:${PORT}`)
})
