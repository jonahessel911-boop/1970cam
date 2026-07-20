/**
 * Prototype password hashing for wifi credentials.
 * Productie: argon2id aan server-side + encrypted delivery naar camera.
 * Nooit plaintext wifi-wachtwoorden bewaren of loggen.
 */
export async function hashWifiPassword(password: string): Promise<string> {
  const data = new TextEncoder().encode(`1970cam-wifi:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  const bytes = Array.from(new Uint8Array(digest))
  return bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** WPA/WPA2 persoonlijk: minimaal 8 tekens */
export function isValidWifiPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 63
}
