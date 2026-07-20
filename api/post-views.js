import { adminClient, CURRENT_USER_ID, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    const { error } = await sb.from('post_views').upsert({
      post_id: body.postId,
      user_id: CURRENT_USER_ID,
      viewed_at: new Date().toISOString(),
    })
    if (error) return send(res, 400, { error: error.message })
    const { count } = await sb
      .from('post_views')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', body.postId)
    return send(res, 200, { viewCount: count ?? 0 })
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
