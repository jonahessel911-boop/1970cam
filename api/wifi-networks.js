import { adminClient, CURRENT_USER_ID, CAM_FAY, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    const { data, error } = await sb
      .from('wifi_networks')
      .upsert(
        {
          user_id: CURRENT_USER_ID,
          camera_id: CAM_FAY,
          ssid: body.ssid,
          password_hash: body.passwordHash,
          password_algo: body.passwordAlgo || 'sha256-proto',
          is_active: true,
          uploads_enabled: true,
          last_connected_at: new Date().toISOString(),
          provisioned_at: new Date().toISOString(),
          sync_interval_min: 10,
        },
        { onConflict: 'camera_id,ssid' },
      )
      .select()
      .single()
    if (error) return send(res, 400, { error: error.message })
    return send(res, 200, data)
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
