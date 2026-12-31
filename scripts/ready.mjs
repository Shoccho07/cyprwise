/** Lists what is still missing before each income feature turns on: npm run ready */
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const outDir = await mkdtemp(join(process.cwd(), '.ready-'))
try {
  await build({ logLevel: 'error', configFile: false, build: { ssr: 'src/config/business.ts', outDir, emptyOutDir: true } })
  const { LIVE, requirements } = await import(pathToFileURL(join(outDir, 'business.js')).href)
  const names = {
    forAdvisers: 'For advisers page',
    adviserRequests: 'Adviser requests',
    plan: 'Paid relocation plan',
    newsletter: 'Rule change emails (optional)',
  }
  for (const [id, list] of Object.entries(requirements(LIVE))) {
    console.log(`\n${list.every((item) => item.done) ? 'ON ' : 'OFF'}  ${names[id]}`)
    for (const item of list) console.log(`     ${item.done ? '[x]' : '[ ]'} ${item.label}`)
  }
  console.log('\nFill in src/config/business.ts. Secrets for Cloudflare are listed in the README.\n')
} finally {
  await rm(outDir, { recursive: true, force: true })
}
