import { adminClient, CURRENT_USER_ID, readJson, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'PATCH') return send(res, 405, { error: 'Method not allowed' })
  try {
    const body = await readJson(req)
    const sb = adminClient()
    const patch = {}
    if (body.avatarUrl !== undefined) patch.avatar_url = body.avatarUrl
    if (body.bio !== undefined) patch.bio = body.bio
    if (body.displayName !== undefined) patch.display_name = body.displayName
    const { data, error } = await sb
      .from('users')
      .update(patch)
      .eq('id', CURRENT_USER_ID)
      .select()
      .single()
    if (error) return send(res, 400, { error: error.message })
    return send(res, 200, data)
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
