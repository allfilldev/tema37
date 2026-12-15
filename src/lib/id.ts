const ALPHA = 'abcdefghijklmnopqrstuvwxyz0123456789'

/** Id acak pendek. Tidak memakai crypto.randomUUID supaya tetap jalan di http LAN (konteks tidak aman). */
export function randomId(len = 16): string {
  const bytes = new Uint8Array(len)
  globalThis.crypto.getRandomValues(bytes)
  let out = ''
  for (const b of bytes) out += ALPHA[b % ALPHA.length]
  return out
}
