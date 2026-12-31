/**
 * Runs after the Vite builds. Turns every page into a real HTML file with its own title,
 * description and structured data, so search engines and slow phones get content at once.
 * Also writes 404.html, sitemap.xml and robots.txt.
 */
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssr = join(root, '.ssr')

// The SSR build is asked to name this file entry-server.js (see vite.config.ts).
// Fall back to finding whatever entry-server*.js file exists, so a change in
// Vite's naming can never silently break the whole site build again.
const ssrEntryCandidates = (await readdir(ssr)).filter(
  (name) => /^entry-server(-[\w-]+)?\.js$/.test(name),
)
if (ssrEntryCandidates.length === 0) {
  throw new Error(`No entry-server*.js file found in ${ssr}. The SSR build step may have failed.`)
}
if (ssrEntryCandidates.length > 1) {
  throw new Error(
    `Found more than one entry-server*.js file in ${ssr}: ${ssrEntryCandidates.join(', ')}. ` +
      `Delete .ssr and rebuild.`,
  )
}
const { ALL_PATHS, BRAND, getPageMeta, renderPage, SEARCH_PATHS } = await import(
  pathToFileURL(join(ssr, ssrEntryCandidates[0])).href
)

const template = await readFile(join(dist, 'index.html'), 'utf8')
const manifest = JSON.parse(await readFile(join(dist, '.vite/manifest.json'), 'utf8'))

const escape = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const PAGE_FILES = {
  '/': 'src/features/home/HomePage.tsx',
  '/salary-optimizer': 'src/features/salary/SalaryPage.tsx',
  '/non-dom-founder': 'src/features/founder/FounderPage.tsx',
  '/salary-or-dividend': 'src/features/mix/MixPage.tsx',
  '/examples': 'src/features/examples/ExamplesPage.tsx',
  '/plan': 'src/features/plan/PlanPage.tsx',
  '/checkout': 'src/features/checkout/CheckoutPage.tsx',
  '/adviser': 'src/features/adviser/AdviserPage.tsx',
  '/request-sent': 'src/features/adviser/SentPage.tsx',
  '/for-advisers': 'src/features/adviser/ForAdvisersPage.tsx',
  '/terms': 'src/features/content/TermsPage.tsx',
  '/residency-counter': 'src/features/residency/ResidencyPage.tsx',
  '/cost-of-living': 'src/features/relocation/CostPage.tsx',
  '/relocation-checklist': 'src/features/checklist/ChecklistPage.tsx',
  '/guides': 'src/features/content/GuidesPage.tsx',
  '/methodology': 'src/features/content/MethodologyPage.tsx',
  '/about': 'src/features/content/AboutPage.tsx',
  '/privacy': 'src/features/content/PrivacyPage.tsx',
}

function filesFor(path) {
  const start = PAGE_FILES[path] ?? (path.startsWith('/guides/')
    ? 'src/features/content/GuidePage.tsx'
    : path.startsWith('/examples/')
      ? 'src/features/examples/ExamplePage.tsx'
      : 'src/features/content/NotFoundPage.tsx')
  const seen = new Set()
  const visit = (key) => {
    if (seen.has(key) || !manifest[key] || manifest[key].isEntry) return
    seen.add(key)
    manifest[key].imports?.forEach(visit)
  }
  visit(start)
  return [...seen].map((key) => manifest[key].file)
}

const font = Object.values(manifest)
  .flatMap((entry) => [entry.file, ...(entry.assets ?? [])])
  .find((file) => file.endsWith('.woff2'))

function head(path) {
  const meta = getPageMeta(path)
  const image = `${BRAND.siteUrl}/${BRAND.assets.social}`
  const already = (file) => template.includes(file)
  return [
    `<title>${escape(meta.title)}</title>`,
    `<meta name="description" content="${escape(meta.description)}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex' : 'index, follow'}" />`,
    `<link rel="canonical" href="${escape(meta.canonical)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${BRAND.name}" />`,
    `<meta property="og:title" content="${escape(meta.title)}" />`,
    `<meta property="og:description" content="${escape(meta.description)}" />`,
    `<meta property="og:url" content="${escape(meta.canonical)}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escape(`${BRAND.name}. ${BRAND.tagline}`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    font ? `<link rel="preload" href="/${font}" as="font" type="font/woff2" crossorigin />` : '',
    ...filesFor(path)
      .filter((file) => file.endsWith('.js') && !already(file))
      .map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
    ...meta.structuredData.map(
      (data) => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
    ),
  ]
    .filter(Boolean)
    .join('\n    ')
}

async function write(path, file) {
  const html = template
    .replace(/<!--seo-start-->[\s\S]*<!--seo-end-->/, () => head(path))
    .replace('<div id="root"></div>', `<div id="root">${await renderPage(path)}</div>`)
  await mkdir(dirname(join(dist, file)), { recursive: true })
  await writeFile(join(dist, file), html)
}

for (const path of ALL_PATHS) await write(path, path === '/' ? 'index.html' : `${path.slice(1)}.html`)
await write('/404', '404.html')

const today = new Date().toISOString().slice(0, 10)
await writeFile(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SEARCH_PATHS.map(
    (path) => `  <url><loc>${getPageMeta(path).canonical}</loc><lastmod>${today}</lastmod></url>`,
  ).join('\n')}\n</urlset>\n`,
)
await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /go/\nDisallow: /api/\n\nSitemap: ${BRAND.siteUrl}/sitemap.xml\n`)

await rm(join(dist, '.vite'), { recursive: true, force: true })
await rm(ssr, { recursive: true, force: true })
console.log(`Wrote ${ALL_PATHS.length + 1} pages, sitemap.xml and robots.txt for ${BRAND.siteUrl}`)
