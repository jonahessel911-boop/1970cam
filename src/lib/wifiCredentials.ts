/**
 * Echte wifi-koppeling voor de camera.
 *
 * Flow:
 * 1. POST /api/wifi-provision { ssid, password }
 *    → lokale CoreWLAN probeert te joinen met het echte wachtwoord
 *    → alleen bij succes: hash opslaan + wifi_link_events.status = connected
 * 2. UI toont "gekoppeld" alleen als de backend connected teruggeeft
 *
 * Productie (hardware): camera doet de join en POSTt /api/camera/wifi-signal.
 * Browser kan zelf geen wifi-wachtwoorden verifiëren.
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

export type WifiProvisionResult = {
  ok: boolean
  linked: boolean
  ssid?: string
  eventId?: string
  /** wrong_password | network_not_found | cannot_verify | invalid_format | backend_error */
  reason?: string
  source?: 'corewlan' | 'camera' | 'reject'
  message?: string
}

/**
 * Stuurt SSID + wachtwoord naar de server/camera-sim.
 * Wachtwoord gaat NOOIT naar Supabase als plaintext — alleen naar lokale verify,
 * daarna alleen de hash bij succes.
 */
export async function provisionWifiLink(
  ssid: string,
  password: string,
): Promise<WifiProvisionResult> {
  if (!ssid.trim()) {
    return {
      ok: false,
      linked: false,
      reason: 'network_not_found',
      source: 'reject',
    }
  }
  if (!isValidWifiPassword(password)) {
    return {
      ok: false,
      linked: false,
      reason: 'invalid_format',
      source: 'reject',
    }
  }

  try {
    const res = await fetch('/api/wifi-provision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ssid, password }),
    })
    const data = (await res.json().catch(() => ({}))) as WifiProvisionResult & {
      error?: string
    }
    if (!res.ok) {
      return {
        ok: false,
        linked: false,
        reason: data.reason || 'backend_error',
        source: 'reject',
        message: data.error || data.message,
      }
    }
    return {
      ok: Boolean(data.ok && data.linked),
      linked: Boolean(data.linked),
      ssid: data.ssid ?? ssid,
      eventId: data.eventId,
      reason: data.reason,
      source: data.source,
      message: data.message,
    }
  } catch {
    return {
      ok: false,
      linked: false,
      reason: 'cannot_verify',
      source: 'reject',
      message:
        'Geen koppel-API bereikbaar. Draai lokaal (npm run dev) voor een echte wifi-check.',
    }
  }
}

/** Poll backend: staat dit SSID al als connected in de DB? */
export async function fetchWifiLinkStatus(ssid: string): Promise<{
  linked: boolean
  lastConnectedAt?: string | null
}> {
  try {
    const res = await fetch(
      `/api/wifi-link-status?ssid=${encodeURIComponent(ssid)}`,
    )
    if (!res.ok) return { linked: false }
    const data = (await res.json()) as {
      linked?: boolean
      lastConnectedAt?: string | null
    }
    return {
      linked: Boolean(data.linked),
      lastConnectedAt: data.lastConnectedAt,
    }
  } catch {
    return { linked: false }
  }
}

export function wifiProvisionErrorMessage(result: WifiProvisionResult): string {
  if (result.message) return result.message
  switch (result.reason) {
    case 'wrong_password':
      return 'Verbinden mislukt. Controleer je wifi-wachtwoord.'
    case 'network_not_found':
      return 'Netwerk niet gevonden in de buurt. Kies een zichtbaar netwerk.'
    case 'invalid_format':
      return 'Wifi-wachtwoord moet 8–63 tekens zijn (WPA).'
    case 'cannot_verify':
      return 'Geen echte wifi-check mogelijk. Draai de app lokaal op je Mac (npm run dev).'
    case 'backend_error':
      return 'Server kon de koppeling niet bevestigen. Probeer opnieuw.'
    default:
      return 'Verbinden mislukt. Controleer je wifi-wachtwoord.'
  }
}

/** @deprecated use provisionWifiLink */
export async function verifyWifiPassword(
  ssid: string,
  password: string,
): Promise<{
  ok: boolean
  reason?: string
  source?: string
}> {
  const r = await provisionWifiLink(ssid, password)
  return { ok: r.ok && r.linked, reason: r.reason, source: r.source }
}

/** @deprecated use wifiProvisionErrorMessage */
export function wifiVerifyErrorMessage(result: {
  reason?: string
  message?: string
}): string {
  return wifiProvisionErrorMessage({
    ok: false,
    linked: false,
    reason: result.reason as WifiProvisionResult['reason'],
    message: result.message,
  })
}
