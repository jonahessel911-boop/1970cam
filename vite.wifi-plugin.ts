import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { Plugin } from 'vite'

const execFileAsync = promisify(execFile)

export type ScannedNetwork = {
  ssid: string
  signal: string | null
  secure: boolean
  current: boolean
}

async function scanWifiNetworks(): Promise<{
  networks: ScannedNetwork[]
  source: string
}> {
  const bySsid = new Map<string, ScannedNetwork>()

  // Nearby / current from system_profiler
  try {
    const { stdout } = await execFileAsync(
      'system_profiler',
      ['SPAirPortDataType', '-json'],
      { timeout: 12000, maxBuffer: 8 * 1024 * 1024 },
    )
    const data = JSON.parse(stdout)
    const iface =
      data?.SPAirPortDataType?.[0]?.spairport_airport_interfaces?.[0]
    if (iface) {
      const current = iface.spairport_current_network_information ?? {}
      for (const [key, value] of Object.entries(current)) {
        if (!value || typeof value !== 'object' || key.startsWith('_')) continue
        const v = value as Record<string, string>
        if (!v.spairport_network_channel && !v.spairport_security_mode) continue
        bySsid.set(key, {
          ssid: key,
          signal: v.spairport_signal_noise ?? null,
          secure: Boolean(v.spairport_security_mode),
          current: true,
        })
      }

      const others = iface.spairport_airport_other_local_wireless_networks
      if (Array.isArray(others)) {
        for (const n of others) {
          const ssid = n?._name
          if (!ssid || typeof ssid !== 'string') continue
          const existing = bySsid.get(ssid)
          bySsid.set(ssid, {
            ssid,
            signal: n.spairport_signal_noise ?? existing?.signal ?? null,
            secure: Boolean(n.spairport_security_mode),
            current: existing?.current ?? false,
          })
        }
      }
    }
  } catch {
    // ignore — fall through to preferred networks
  }

  // Preferred / known networks on this Mac (real neighborhood SSIDs)
  try {
    const { stdout } = await execFileAsync(
      'networksetup',
      ['-listpreferredwirelessnetworks', 'en0'],
      { timeout: 5000 },
    )
    for (const line of stdout.split('\n').slice(1)) {
      const ssid = line.trim()
      if (!ssid || bySsid.has(ssid)) continue
      bySsid.set(ssid, {
        ssid,
        signal: null,
        secure: true,
        current: false,
      })
    }
  } catch {
    // ignore
  }

  const networks = [...bySsid.values()].sort((a, b) => {
    if (a.current !== b.current) return a.current ? -1 : 1
    return a.ssid.localeCompare(b.ssid)
  })

  return {
    networks,
    source: networks.length ? 'local-scan' : 'empty',
  }
}

/** Dev-only API: GET /api/wifi-networks → real SSIDs from this Mac */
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
