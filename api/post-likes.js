import { adminClient, CURRENT_USER_ID, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    if (body.liked) {
      const { error } = await sb.from('post_likes').upsert({
        post_id: body.postId,
        user_id: CURRENT_USER_ID,
      })
      if (error) return send(res, 400, { error: error.message })
    } else {
      const { error } = await sb
        .from('post_likes')
        .delete()
        .eq('post_id', body.postId)
        .eq('user_id', CURRENT_USER_ID)
      if (error) return send(res, 400, { error: error.message })
    }
    return send(res, 200, { ok: true })
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
