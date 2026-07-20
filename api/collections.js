import { adminClient, CURRENT_USER_ID, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    const { data: col, error } = await sb
      .from('collections')
      .insert({ owner_id: CURRENT_USER_ID, title: body.title })
      .select()
      .single()
    if (error) return send(res, 400, { error: error.message })
    const photoIds = body.photoIds ?? []
    if (photoIds.length) {
      const { error: cpErr } = await sb.from('collection_photos').insert(
        photoIds.map((photo_id, position) => ({
          collection_id: col.id,
          photo_id,
          position,
        })),
      )
      if (cpErr) return send(res, 400, { error: cpErr.message })
    }
    return send(res, 200, col)
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
