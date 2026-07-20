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
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY missing')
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
 * Hardware-callback: camera meldt dat wifi-join gelukt (of mislukt) is.
 * Body: { ssid, status: 'connected'|'failed', passwordHash?, reason? }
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
    const status = body.status === 'connected' ? 'connected' : 'failed'
    const passwordHash =
      typeof body.passwordHash === 'string' && body.passwordHash.length > 16
        ? body.passwordHash
        : createHash('sha256')
            .update(`1970cam-wifi:camera-reported:${ssid}`, 'utf8')
            .digest('hex')

    if (!ssid) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'ssid required' }))
      return
    }

    const sb = admin()
    const now = new Date().toISOString()

    const { data: event, error: evErr } = await sb
      .from('wifi_link_events')
      .insert({
        user_id: CURRENT_USER_ID,
        camera_id: body.cameraId || CAM_FAY,
        ssid,
        status,
        source: 'camera',
        error_reason: status === 'failed' ? body.reason || 'join_failed' : null,
        resolved_at: now,
      })
      .select('id')
      .maybeSingle()

    // Tabel kan nog ontbreken — ga door met wifi_networks
    if (evErr && !String(evErr.message).includes('wifi_link_events')) {
      // ignore missing table
    }

    if (status === 'connected') {
      const { error } = await sb.from('wifi_networks').upsert(
        {
          user_id: CURRENT_USER_ID,
          camera_id: body.cameraId || CAM_FAY,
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
      if (error) {
        res.statusCode = 400
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: error.message }))
        return
      }
    }

    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        ok: true,
        linked: status === 'connected',
        eventId: event?.id,
        ssid,
        source: 'camera',
      }),
    )
  } catch (e) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        error: e instanceof Error ? e.message : String(e),
      }),
    )
  }
}
