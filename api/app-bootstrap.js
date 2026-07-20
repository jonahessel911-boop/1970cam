import { adminClient, CURRENT_USER_ID, send } from './_lib.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' })
  try {
    const sb = adminClient()
    const [
      { data: users, error: uErr },
      { data: cameras, error: cErr },
      { data: photos, error: pErr },
      { data: posts, error: poErr },
      { data: likes },
      { data: comments },
      { data: views },
      { data: collections },
      { data: collectionPhotos },
      { data: wifi },
      { data: follows },
    ] = await Promise.all([
      sb.from('users').select('*'),
      sb.from('cameras').select('*'),
      sb.from('photos').select('*').order('taken_at', { ascending: false }),
      sb.from('posts').select('*').order('created_at', { ascending: false }),
      sb.from('post_likes').select('*'),
      sb.from('post_comments').select('*').order('created_at'),
      sb.from('post_views').select('*'),
      sb.from('collections').select('*').order('created_at', { ascending: false }),
      sb.from('collection_photos').select('*').order('position'),
      sb.from('wifi_networks').select('*').eq('user_id', CURRENT_USER_ID),
      sb.from('follows').select('*'),
    ])
    if (uErr) throw uErr
    if (cErr) throw cErr
    if (pErr) throw pErr
    if (poErr) throw poErr
    return send(res, 200, {
      currentUserId: CURRENT_USER_ID,
      users: users ?? [],
      cameras: cameras ?? [],
      photos: photos ?? [],
      posts: posts ?? [],
      likes: likes ?? [],
      comments: comments ?? [],
      views: views ?? [],
      collections: collections ?? [],
      collectionPhotos: collectionPhotos ?? [],
      wifi: wifi ?? [],
      follows: follows ?? [],
    })
  } catch (e) {
    return send(res, 500, { error: e instanceof Error ? e.message : String(e) })
  }
}
