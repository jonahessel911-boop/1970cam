import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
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

/** Dev-only API: GET /api/wifi-networks → nearby SSIDs only */
export function wifiScanPlugin(): Plugin {
  return {
    name: 'wifi-scan-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split('?')[0] !== '/api/wifi-networks') {
          next()
          return
        }
        try {
          const result = await scanWifiNetworks()
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(result))
        } catch (err) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(
            JSON.stringify({
              networks: [],
              source: 'error',
              error: err instanceof Error ? err.message : 'scan failed',
            }),
          )
        }
      })
    },
  }
}
