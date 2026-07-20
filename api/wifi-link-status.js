import { createClient } from '@supabase/supabase-js'

const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'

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

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.statusCode = 405
    res.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  const ssid = String(req.query?.ssid ?? '').trim()
  const sb = admin()
  if (!sb || !ssid) {
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ linked: false }))
    return
  }

  const { data: net } = await sb
    .from('wifi_networks')
    .select('last_connected_at, provisioned_at')
    .eq('user_id', CURRENT_USER_ID)
    .eq('ssid', ssid)
    .maybeSingle()

  const linked = Boolean(net?.provisioned_at || net?.last_connected_at)
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/json')
  res.end(
    JSON.stringify({
      linked,
      lastConnectedAt: net?.last_connected_at ?? net?.provisioned_at ?? null,
    }),
  )
}
