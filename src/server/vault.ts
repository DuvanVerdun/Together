// Keeps saved keys unreadable in the database. They are locked with a key made from SESSION_SECRET.
const IV_BYTES = 12

const bytes = (text: string) => new TextEncoder().encode(text)

async function cipherKey(secret: string) {
  const material = await crypto.subtle.importKey('raw', bytes(secret), 'HKDF', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: bytes('accpal saved keys') },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Encrypts a text. The result is safe to store. */
export async function seal(secret: string, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const locked = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await cipherKey(secret),
    bytes(text),
  )
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(locked)))
}

/** The original text, or null if the secret changed or the data was altered. */
export async function unseal(secret: string, sealed: string): Promise<string | null> {
  try {
    const data = Uint8Array.from(atob(sealed), (char) => char.charCodeAt(0))
    const text = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: data.slice(0, IV_BYTES) },
      await cipherKey(secret),
      data.slice(IV_BYTES),
    )
    return new TextDecoder().decode(text)
  } catch {
    return null
  }
}
