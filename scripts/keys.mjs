/** Prints a new key pair for purchase keys. Run once: npm run keys */
import { createKeys } from '../functions/_lib/planKey.ts'

const { privateKey, publicKey } = await createKeys()
console.log(`
1. Copy this into src/config/business.ts as plan.publicKey. It is safe to publish:

${publicKey}

2. Save this in Cloudflare as the secret PLAN_SIGNING_KEY. Never put it in the code:

${privateKey}

If you ever change these keys, plans people already bought stop opening until they use their order link again.
`)
