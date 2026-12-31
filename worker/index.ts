/**
 * The Worker entry point for Cloudflare. Static files in dist/ are served directly by
 * Cloudflare and never reach this file (see "run_worker_first" in wrangler.jsonc); this
 * only runs for the few dynamic routes, reusing the exact same handlers that the local
 * dev server (scripts/serve.mjs) and the end-to-end tests already use.
 */
import { onRequestPost as postEnquiry } from '../functions/api/enquiry.ts'
import { onRequestGet as getUnlock } from '../functions/api/unlock.ts'
import { onRequestGet as getGo } from '../functions/go/[target].ts'
import type { Env } from '../functions/_lib/types.ts'

/** The part of Cloudflare's static-assets binding that this file uses. */
interface AssetsBinding {
  fetch(request: Request): Promise<Response>
}

interface WorkerEnv extends Env {
  ASSETS: AssetsBinding
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const path = new URL(request.url).pathname

    if (request.method === 'POST' && path === '/api/enquiry') {
      return postEnquiry({ request, env, params: {} })
    }
    if (request.method === 'GET' && path === '/api/unlock') {
      return getUnlock({ request, env, params: {} })
    }
    const goTarget = /^\/go\/([^/]+)$/.exec(path)
    if (request.method === 'GET' && goTarget?.[1]) {
      return getGo({ request, env, params: { target: goTarget[1] } })
    }

    // Reached only if something requests an unknown /api/* or /go/* address
    // (wrangler.jsonc routes only those paths here; everything else is a
    // static file already served straight from dist/).
    return env.ASSETS.fetch(request)
  },
}
