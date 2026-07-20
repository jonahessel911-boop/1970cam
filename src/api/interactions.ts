/**
 * Client API for every in-app interaction.
 * Dev: Vite /api/* proxy (service role on server).
 * Fallback: direct Supabase tables / RPCs via anon key.
 */
import { CURRENT_USER_ID, supabase } from '../lib/supabase'

async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(path, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      return {
        ok: false,
        error: (body as { error?: string }).error || `HTTP ${res.status}`,
      }
    }
    return { ok: true, data: body as T }
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : String(e),
    }
  }
}

/** Like / unlike a post */
export async function toggleLike(postId: string, liked: boolean) {
  const viaApi = await api('/api/post-likes', {
    method: 'POST',
    body: JSON.stringify({ postId, liked }),
  })
  if (viaApi.ok) return viaApi.data

  if (liked) {
    const { error } = await supabase.from('post_likes').upsert({
      post_id: postId,
      user_id: CURRENT_USER_ID,
    })
    if (error) throw error
  } else {
    const { error } = await supabase
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', CURRENT_USER_ID)
    if (error) throw error
  }
}

/** Record that the current user viewed a post */
export async function recordView(postId: string) {
  const viaApi = await api('/api/post-views', {
    method: 'POST',
    body: JSON.stringify({ postId }),
  })
  if (viaApi.ok) return viaApi.data

  const { error } = await supabase.from('post_views').upsert({
    post_id: postId,
    user_id: CURRENT_USER_ID,
    viewed_at: new Date().toISOString(),
  })
  if (error) throw error
}

/** Add a comment */
export async function addComment(postId: string, body: string) {
  const viaApi = await api<{ id: string; body: string }>('/api/post-comments', {
    method: 'POST',
    body: JSON.stringify({ postId, body }),
  })
  if (viaApi.ok) return viaApi.data

  const { data, error } = await supabase
    .from('post_comments')
    .insert({
      post_id: postId,
      author_id: CURRENT_USER_ID,
      body,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Follow another user */
export async function followUser(userId: string) {
  const viaApi = await api('/api/follows', {
    method: 'POST',
    body: JSON.stringify({ userId, follow: true }),
  })
  if (viaApi.ok) return

  const { error } = await supabase.from('follows').upsert({
    follower_id: CURRENT_USER_ID,
    following_id: userId,
  })
  if (error) throw error
}

/** Unfollow */
export async function unfollowUser(userId: string) {
  const viaApi = await api('/api/follows', {
    method: 'POST',
    body: JSON.stringify({ userId, follow: false }),
  })
  if (viaApi.ok) return

  const { error } = await supabase
    .from('follows')
    .delete()
    .eq('follower_id', CURRENT_USER_ID)
    .eq('following_id', userId)
  if (error) throw error
}

/** Update own profile fields */
export async function updateProfile(patch: {
  avatarUrl?: string | null
  bio?: string
  displayName?: string
}) {
  const viaApi = await api('/api/users/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  if (viaApi.ok) return viaApi.data

  const row: Record<string, unknown> = {}
  if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl
  if (patch.bio !== undefined) row.bio = patch.bio
  if (patch.displayName !== undefined) row.display_name = patch.displayName
  const { data, error } = await supabase
    .from('users')
    .update(row)
    .eq('id', CURRENT_USER_ID)
    .select()
    .single()
  if (error) throw error
  return data
}

/** Notifications / locale */
export async function updateSettings(patch: {
  notificationsEnabled?: boolean
  locale?: string
}) {
  const viaApi = await api('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  if (viaApi.ok) return viaApi.data

  const { data, error } = await supabase
    .from('user_settings')
    .upsert({
      user_id: CURRENT_USER_ID,
      notifications_enabled: patch.notificationsEnabled ?? true,
      locale: patch.locale ?? 'nl-NL',
    })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Instagram / VSCO / DispoCam link */
export async function upsertConnection(payload: {
  provider: 'instagram' | 'vsco' | 'dispocam' | 'facebook' | 'whatsapp'
  externalUsername?: string
  isActive: boolean
}) {
  const viaApi = await api('/api/connections', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (viaApi.ok) return viaApi.data

  const { data, error } = await supabase
    .from('connections')
    .upsert(
      {
        user_id: CURRENT_USER_ID,
        provider: payload.provider,
        external_username: payload.externalUsername ?? null,
        is_active: payload.isActive,
        revoked_at: payload.isActive ? null : new Date().toISOString(),
      },
      { onConflict: 'user_id,provider' },
    )
    .select()
    .single()
  if (error) throw error
  return data
}

/** Create a feed post */
export async function createPost(payload: {
  photoId: string
  caption?: string
  location?: string
  sharedVia?: 'instagram' | 'vsco' | 'dispocam' | 'facebook' | 'whatsapp' | null
}) {
  const viaApi = await api<{ id: string }>('/api/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (viaApi.ok) return viaApi.data

  const { data, error } = await supabase
    .from('posts')
    .insert({
      author_id: CURRENT_USER_ID,
      photo_id: payload.photoId,
      caption: payload.caption ?? '',
      location: payload.location ?? '',
      shared_via: payload.sharedVia ?? null,
    })
    .select()
    .single()
  if (error) throw error
  return data
}

/** Create collection with photos */
export async function createCollection(title: string, photoIds: string[]) {
  const viaApi = await api<{ id: string; title: string }>('/api/collections', {
    method: 'POST',
    body: JSON.stringify({ title, photoIds }),
  })
  if (viaApi.ok) return viaApi.data

  const { data: col, error } = await supabase
    .from('collections')
    .insert({ owner_id: CURRENT_USER_ID, title })
    .select()
    .single()
  if (error) throw error
  if (photoIds.length) {
    const { error: cpErr } = await supabase.from('collection_photos').insert(
      photoIds.map((photo_id, position) => ({
        collection_id: col.id,
        photo_id,
        position,
      })),
    )
    if (cpErr) throw cpErr
  }
  return col
}

/** Persist wifi credentials (hashed) */
export async function saveWifiNetwork(payload: {
  ssid: string
  passwordHash: string
  passwordAlgo: string
}) {
  const viaApi = await api('/api/wifi-networks', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (viaApi.ok) return viaApi.data

  const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  const { data, error } = await supabase
    .from('wifi_networks')
    .upsert(
      {
        user_id: CURRENT_USER_ID,
        camera_id: CAM_FAY,
        ssid: payload.ssid,
        password_hash: payload.passwordHash,
        password_algo: payload.passwordAlgo,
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
  if (error) throw error
  return data
}

/** Fetch full profile bundle (user + camera + counts + settings) */
export async function getProfileBundle(userId: string = CURRENT_USER_ID) {
  const viaApi = await api(`/api/profiles/${userId}`)
  if (viaApi.ok) return viaApi.data

  const { data, error } = await supabase.rpc('get_profile_bundle', {
    p_user_id: userId,
  })
  if (!error && data) return data

  const { data: user } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single()
  return { user }
}
