/** A purchase key is "payload.signature". Only the server can sign it, and the browser can check it. */
const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256' } as const
const SIGNATURE = { name: 'ECDSA', hash: 'SHA-256' } as const

const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const decode = (text: string) => Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0))
const text = (value: string) => new TextEncoder().encode(value)

export async function createKeys() {
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ['sign', 'verify'])
  return {
    privateKey: encode(new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))),
    publicKey: encode(new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey))),
  }
}

export async function signPlan(transaction: string, privateKey: string): Promise<string> {
  const key = await crypto.subtle.importKey('pkcs8', decode(privateKey), ALGORITHM, false, ['sign'])
  const payload = encode(text(transaction))
  return `${payload}.${encode(new Uint8Array(await crypto.subtle.sign(SIGNATURE, key, text(payload))))}`
}

export async function isValidPlanKey(planKey: string, publicKey: string): Promise<boolean> {
  try {
    const [payload, signature, ...rest] = planKey.split('.')
    if (!payload || !signature || rest.length) return false
    const key = await crypto.subtle.importKey('spki', decode(publicKey), ALGORITHM, false, ['verify'])
    return await crypto.subtle.verify(SIGNATURE, key, decode(signature), text(payload))
  } catch {
    return false
  }
}
