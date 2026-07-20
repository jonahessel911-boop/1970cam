import { createClient } from '@supabase/supabase-js'
import { createHash } from 'node:crypto'

const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'
const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

function admin() {
  const url =
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    'https://wwwxjycoiqfmsglvrwzo.supabase.co'
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return null
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body)
      return
    }
    let raw = ''
    req.on('data', (c) => {
      raw += c
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

/**
 * Op Vercel draait geen CoreWLAN.
 * Echte join gebeurt op de camera → POST /api/camera/wifi-signal.
 * Dit endpoint weigert stille "OK" zonder hardware-signaal.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405
    res.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  try {
    const body = await readBody(req)
    const ssid = String(body.ssid ?? '').trim()
    const password = String(body.password ?? '')

    if (!ssid || password.length < 8) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(
        JSON.stringify({
          ok: false,
          linked: false,
          reason: 'invalid_format',
        }),
      )
      return
    }

    // Cloud kan niet joinen op jouw thuis-wifi. Check of camera al een
    // succes-signaal heeft gestuurd (of lokale Mac-dev heeft gekoppeld).
    const sb = admin()
    if (sb) {
      const { data: net } = await sb
        .from('wifi_networks')
        .select('ssid, provisioned_at, last_connected_at')
        .eq('user_id', CURRENT_USER_ID)
        .eq('ssid', ssid)
        .maybeSingle()

      if (net?.provisioned_at || net?.last_connected_at) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(
          JSON.stringify({
            ok: true,
            linked: true,
            ssid,
            source: 'camera',
            lastConnectedAt: net.last_connected_at ?? net.provisioned_at,
          }),
        )
        return
      }
    }

    // Geen stille hash-opslag van een ongeverifieerd wachtwoord
    void createHash
    void CAM_FAY

    res.statusCode = 400
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        ok: false,
        linked: false,
        reason: 'cannot_verify',
        message:
          'Geen wifi-succes-signaal van de camera. Koppel lokaal (npm run dev op Mac) of stuur POST /api/camera/wifi-signal vanaf de hardware.',
      }),
    )
  } catch (e) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        ok: false,
        linked: false,
        reason: 'backend_error',
        error: e instanceof Error ? e.message : String(e),
      }),
    )
  }
}
