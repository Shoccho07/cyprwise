/**
 * Serves dist/ the way Cloudflare Pages does: clean addresses, _redirects, the headers from
 * _headers, the functions with an in-memory database, and 404.html with a real 404 status.
 * For local checks only.
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { createGzip } from 'node:zlib'
import { onRequestPost as postEnquiry } from '../functions/api/enquiry.ts'
import { onRequestGet as getUnlock } from '../functions/api/unlock.ts'
import { onRequestGet as getGo } from '../functions/go/[target].ts'

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist')
const port = Number(process.env.PORT ?? 4173)
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json',
}

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/ is missing. Run "npm run build" first.')
  process.exit(1)
}

const redirects = new Map(
  readFileSync(join(dist, '_redirects'), 'utf8')
    .split('\n')
    .filter((line) => line.startsWith('/'))
    .map((line) => line.split(/\s+/))
    .map(([from, to, status]) => [from, { to, status: Number(status) }]),
)

const rules = []
for (const line of readFileSync(join(dist, '_headers'), 'utf8').split('\n')) {
  if (line.startsWith('/')) rules.push({ path: line.trim(), headers: [] })
  else if (line.trim() && !line.startsWith('#')) rules.at(-1).headers.push(line.trim().split(/:\s(.*)/s))
}

// The same tables as on Cloudflare, kept in memory while this server runs.
const sqlite = new DatabaseSync(':memory:')
sqlite.exec(readFileSync(join(dist, '..', 'db', 'schema.sql'), 'utf8'))
const statement = (sql, values = []) => ({
  bind: (...next) => statement(sql, next),
  run: async () => sqlite.prepare(sql).run(...values),
})
const env = { DB: { prepare: (sql) => statement(sql) } }

async function runFunction(request, path) {
  const handler =
    request.method === 'POST' && path === '/api/enquiry'
      ? postEnquiry
      : request.method === 'GET' && path === '/api/unlock'
        ? getUnlock
        : request.method === 'GET' && /^\/go\/[^/]+$/.test(path)
          ? getGo
          : null
  if (!handler) return null
  const chunks = []
  for await (const chunk of request) chunks.push(chunk)
  const url = new URL(request.url, `http://${request.headers.host}`)
  const init = { method: request.method, headers: request.headers }
  if (request.method === 'POST') init.body = Buffer.concat(chunks)
  return handler({ request: new Request(url, init), env, params: { target: path.split('/')[2] } })
}

const isFile = (path) => existsSync(path) && statSync(path).isFile()

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  const answer = await runFunction(request, path)
  if (answer) return response.writeHead(answer.status, Object.fromEntries(answer.headers)).end(await answer.text())
  // Lets the browser tests look at what was stored.
  if (path === '/__test/enquiries') {
    return response.writeHead(200, { 'Content-Type': 'application/json' }).end(
      JSON.stringify({ enquiries: sqlite.prepare('SELECT * FROM enquiries').all(), clicks: sqlite.prepare('SELECT * FROM clicks').all() }),
    )
  }
  const redirect = redirects.get(path)
  if (redirect) return response.writeHead(redirect.status, { Location: redirect.to }).end()

  const safe = normalize(path).replace(/^(\.\.[/\\])+/, '')
  const found = [join(dist, safe), join(dist, `${safe.replace(/\/$/, '')}.html`), join(dist, safe, 'index.html')].find(isFile)
  const file = found ?? join(dist, '404.html')
  const type = TYPES[extname(file)] ?? 'application/octet-stream'
  const headers = { 'Content-Type': type }
  for (const rule of rules) {
    if (rule.path.endsWith('*') ? path.startsWith(rule.path.slice(0, -1)) : rule.path === path) {
      // The upgrade directive would break plain http on localhost.
      for (const [name, value] of rule.headers) {
        if (name.startsWith('! ')) delete headers[name.slice(2)]
        else headers[name] = value.replace('; upgrade-insecure-requests', '')
      }
    }
  }
  delete headers['Strict-Transport-Security']
  const compress = /text|javascript|svg|xml|json/.test(type) && /gzip/.test(request.headers['accept-encoding'] ?? '')
  if (compress) headers['Content-Encoding'] = 'gzip'
  response.writeHead(found ? 200 : 404, headers)
  const stream = createReadStream(file)
  if (compress) stream.pipe(createGzip()).pipe(response)
  else stream.pipe(response)
}).listen(port, () => console.log(`Cyprwise is running at http://localhost:${port}`))
