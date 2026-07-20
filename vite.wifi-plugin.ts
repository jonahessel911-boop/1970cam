import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'

const execFileAsync = promisify(execFile)

export type ScannedNetwork = {
  ssid: string
  signal: string | null
  secure: boolean
  current: boolean
}

const root = path.dirname(fileURLToPath(import.meta.url))
const scanScript = path.join(root, 'scripts', 'wifi-scan.swift')
const verifyScript = path.join(root, 'scripts', 'wifi-verify.swift')

const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'
const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

function loadEnvLocal(): Record<string, string> {
  const envPath = path.join(root, '.env.local')
  if (!fs.existsSync(envPath)) return {}
  const out: Record<string, string> = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return out
}

function mergeNetwork(
  map: Map<string, ScannedNetwork>,
  next: ScannedNetwork,
) {
  const prev = map.get(next.ssid)
  if (!prev) {
    map.set(next.ssid, next)
    return
  }
  const prevRssi = parseRssi(prev.signal)
  const nextRssi = parseRssi(next.signal)
  map.set(next.ssid, {
    ssid: next.ssid,
    signal: nextRssi >= prevRssi ? next.signal : prev.signal,
    secure: prev.secure || next.secure,
    current: prev.current || next.current,
  })
}

function parseRssi(signal: string | null): number {
  if (!signal) return -999
  const n = Number.parseInt(signal, 10)
  return Number.isFinite(n) ? n : -999
}

/** Nearby-only scan via CoreWLAN (no preferred/history list). */
async function scanWithCoreWLAN(): Promise<ScannedNetwork[]> {
  const { stdout } = await execFileAsync(
    'swift',
    [scanScript],
    { timeout: 45000, maxBuffer: 2 * 1024 * 1024 },
  )
  const data = JSON.parse(stdout.trim()) as {
    networks?: ScannedNetwork[]
  }
  return data.networks ?? []
}

/** Nearby networks currently visible to macOS (not saved history). */
async function scanWithSystemProfiler(): Promise<ScannedNetwork[]> {
  const bySsid = new Map<string, ScannedNetwork>()
  const { stdout } = await execFileAsync(
    'system_profiler',
    ['SPAirPortDataType', '-json'],
    { timeout: 12000, maxBuffer: 8 * 1024 * 1024 },
  )
  const data = JSON.parse(stdout)
  const iface =
    data?.SPAirPortDataType?.[0]?.spairport_airport_interfaces?.[0]
  if (!iface) return []

  // Current association (structure varies by macOS version)
  const current = iface.spairport_current_network_information ?? {}
  if (typeof current._name === 'string' && current._name) {
    mergeNetwork(bySsid, {
      ssid: current._name,
      signal: current.spairport_signal_noise ?? null,
      secure: Boolean(current.spairport_security_mode),
      current: true,
    })
  } else {
    for (const [key, value] of Object.entries(current)) {
      if (!value || typeof value !== 'object' || key.startsWith('_')) continue
      const v = value as Record<string, string>
      if (!v.spairport_network_channel && !v.spairport_security_mode) continue
      mergeNetwork(bySsid, {
        ssid: key,
        signal: v.spairport_signal_noise ?? null,
        secure: Boolean(v.spairport_security_mode),
        current: true,
      })
    }
  }

  const others = iface.spairport_airport_other_local_wireless_networks
  if (Array.isArray(others)) {
    for (const n of others) {
      const ssid = n?._name
      if (!ssid || typeof ssid !== 'string') continue
      mergeNetwork(bySsid, {
        ssid,
        signal: n.spairport_signal_noise ?? null,
        secure: Boolean(n.spairport_security_mode),
        current: false,
      })
    }
  }

  return [...bySsid.values()]
}

async function scanWifiNetworks(): Promise<{
  networks: ScannedNetwork[]
  source: string
}> {
  const bySsid = new Map<string, ScannedNetwork>()

  // 1) CoreWLAN live scan — only networks currently in range
  try {
    for (const n of await scanWithCoreWLAN()) {
      mergeNetwork(bySsid, n)
    }
  } catch {
    // CoreWLAN may be unavailable; fall through
  }

  // 2) system_profiler nearby/current as supplement (never preferred/history)
  try {
    for (const n of await scanWithSystemProfiler()) {
      mergeNetwork(bySsid, n)
    }
  } catch {
    // ignore
  }

  const networks = [...bySsid.values()].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1
    const ra = parseRssi(a.signal)
    const rb = parseRssi(b.signal)
    if (ra !== rb) return rb - ra
    return a.ssid.localeCompare(b.ssid)
  })

  return {
    networks,
    source: networks.length ? 'nearby-scan' : 'empty',
  }
}

async function corewlanVerify(
  ssid: string,
  password: string,
): Promise<{ ok: boolean; reason?: string; source: string }> {
  try {
    const { stdout } = await execFileAsync(
      'swift',
      [verifyScript, ssid, password],
      { timeout: 25000, maxBuffer: 1024 * 1024 },
    )
    const data = JSON.parse(stdout.trim()) as {
      ok?: boolean
      reason?: string
      source?: string
    }
    if (typeof data.ok === 'boolean') {
      return {
        ok: data.ok,
        reason: data.reason,
        source: data.source ?? 'corewlan',
      }
    }
  } catch {
    // Swift / CoreWLAN unavailable
  }
  return { ok: false, reason: 'cannot_verify', source: 'reject' }
}

function hashWifiPasswordSync(password: string): string {
  return createHash('sha256')
    .update(`1970cam-wifi:${password}`, 'utf8')
    .digest('hex')
}

function adminClient() {
  const env = loadEnvLocal()
  const url = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key =
    env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * Echte koppeling:
 * 1) CoreWLAN join met plaintext wachtwoord (alleen lokaal, nooit loggen)
 * 2) Bij succes: event + wifi_networks in Supabase (alleen hash)
 */
async function provisionWifi(ssid: string, password: string) {
  const sb = adminClient()
  let eventId: string | undefined

    if (sb) {
      const { data: event, error: evErr } = await sb
        .from('wifi_link_events')
        .insert({
          user_id: CURRENT_USER_ID,
          camera_id: CAM_FAY,
          ssid,
          status: 'pending',
          source: 'corewlan',
        })
        .select('id')
        .maybeSingle()
      if (!evErr) eventId = event?.id
    }

  const verified = await corewlanVerify(ssid, password)

  if (!verified.ok) {
    if (sb && eventId) {
      await sb
        .from('wifi_link_events')
        .update({
          status: 'failed',
          error_reason: verified.reason ?? 'wrong_password',
          resolved_at: new Date().toISOString(),
        })
        .eq('id', eventId)
    }
    return {
      ok: false,
      linked: false,
      ssid,
      eventId,
      reason: verified.reason ?? 'wrong_password',
      source: verified.source,
      message:
        verified.reason === 'cannot_verify'
          ? 'Geen echte wifi-check mogelijk op dit apparaat. Draai npm run dev op je Mac.'
          : undefined,
    }
  }

  const passwordHash = hashWifiPasswordSync(password)
  const now = new Date().toISOString()

  if (sb) {
    await sb.from('wifi_networks').upsert(
      {
        user_id: CURRENT_USER_ID,
        camera_id: CAM_FAY,
        ssid,
        password_hash: passwordHash,
        password_algo: 'sha256-proto',
        is_active: true,
        uploads_enabled: true,
        last_connected_at: now,
        provisioned_at: now,
        sync_interval_min: 10,
      },
      { onConflict: 'camera_id,ssid' },
    )

    if (eventId) {
      await sb
        .from('wifi_link_events')
        .update({
          status: 'connected',
          resolved_at: now,
          error_reason: null,
        })
        .eq('id', eventId)
    } else {
      // Tabel mogelijk nog niet aangemaakt — wifi_networks is het signaal
      const { data: ev } = await sb
        .from('wifi_link_events')
        .insert({
          user_id: CURRENT_USER_ID,
          camera_id: CAM_FAY,
          ssid,
          status: 'connected',
          source: 'corewlan',
          resolved_at: now,
        })
        .select('id')
        .maybeSingle()
      eventId = ev?.id
    }
  }

  return {
    ok: true,
    linked: true,
    ssid,
    eventId,
    source: 'corewlan' as const,
    lastConnectedAt: now,
  }
}

async function linkStatus(ssid: string) {
  const sb = adminClient()
  if (!sb) return { linked: false }

  const { data: net } = await sb
    .from('wifi_networks')
    .select('ssid, last_connected_at, provisioned_at')
    .eq('user_id', CURRENT_USER_ID)
    .eq('ssid', ssid)
    .maybeSingle()

  if (net?.provisioned_at || net?.last_connected_at) {
    return {
      linked: true,
      lastConnectedAt: net.last_connected_at ?? net.provisioned_at,
    }
  }

  const { data: event } = await sb
    .from('wifi_link_events')
    .select('id, status, resolved_at')
    .eq('user_id', CURRENT_USER_ID)
    .eq('ssid', ssid)
    .eq('status', 'connected')
    .order('resolved_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return {
    linked: Boolean(event),
    lastConnectedAt: event?.resolved_at ?? null,
    eventId: event?.id,
  }
}

async function readBody(req: import('vite').Connect.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(Buffer.from(c))
  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(
  res: import('http').ServerResponse,
  status: number,
  body: unknown,
) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

/** Dev-only: nearby SSIDs + echte wifi-provision (CoreWLAN → Supabase) */
export function wifiScanPlugin(): Plugin {
  return {
    name: 'wifi-scan-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathOnly = req.url?.split('?')[0] ?? ''

        if (pathOnly === '/api/wifi-networks' && req.method === 'GET') {
          try {
            const result = await scanWifiNetworks()
            sendJson(res, 200, result)
          } catch (err) {
            sendJson(res, 500, {
              networks: [],
              source: 'error',
              error: err instanceof Error ? err.message : 'scan failed',
            })
          }
          return
        }

        if (pathOnly === '/api/wifi-provision' && req.method === 'POST') {
          try {
            const body = JSON.parse(await readBody(req)) as {
              ssid?: string
              password?: string
            }
            const ssid = body.ssid?.trim() ?? ''
            const password = body.password ?? ''
            if (!ssid || password.length < 8) {
              sendJson(res, 400, {
                ok: false,
                linked: false,
                reason: 'invalid_format',
              })
              return
            }
            const result = await provisionWifi(ssid, password)
            sendJson(res, result.ok ? 200 : 400, result)
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              linked: false,
              reason: 'backend_error',
              error: err instanceof Error ? err.message : 'provision failed',
            })
          }
          return
        }

        if (pathOnly === '/api/wifi-link-status' && req.method === 'GET') {
          try {
            const url = new URL(req.url ?? '', 'http://localhost')
            const ssid = url.searchParams.get('ssid') ?? ''
            const result = await linkStatus(ssid)
            sendJson(res, 200, result)
          } catch (err) {
            sendJson(res, 500, {
              linked: false,
              error: err instanceof Error ? err.message : 'status failed',
            })
          }
          return
        }

        // Legacy alias → provision
        if (pathOnly === '/api/wifi-verify' && req.method === 'POST') {
          try {
            const body = JSON.parse(await readBody(req)) as {
              ssid?: string
              password?: string
            }
            const result = await provisionWifi(
              body.ssid?.trim() ?? '',
              body.password ?? '',
            )
            sendJson(res, result.ok ? 200 : 400, result)
          } catch (err) {
            sendJson(res, 500, {
              ok: false,
              linked: false,
              reason: 'backend_error',
            })
          }
          return
        }

        next()
      })
    },
  }
}
