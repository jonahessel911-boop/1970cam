import { adminClient, CURRENT_USER_ID, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    const { data, error } = await sb
      .from('post_comments')
      .insert({
        post_id: body.postId,
        author_id: CURRENT_USER_ID,
        body: body.body,
      })
      .select()
      .single()
    if (error) return send(res, 400, { error: error.message })
    return send(res, 200, data)
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
