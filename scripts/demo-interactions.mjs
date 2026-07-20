/**
 * Exercise every app interaction against Supabase (service role).
 * Usage: npm run db:demo-interactions
 *
 * Tries RPC functions first; falls back to direct table writes if
 * db/interactions.sql is not applied yet.
 */
import {
  createAdmin,
  FAY,
  MILA,
  NOAH,
  POSTS,
  rpcOrTable,
} from './lib/admin.mjs'

const sb = createAdmin()

function ok(label, detail) {
  console.log(`  ✓ ${label}${detail ? ` — ${detail}` : ''}`)
}

async function demoLike() {
  const data = await rpcOrTable(
    sb,
    'toggle_post_like',
    { p_post_id: POSTS[1], p_user_id: FAY },
    async () => {
      const { data: existing } = await sb
        .from('post_likes')
        .select('*')
        .eq('post_id', POSTS[1])
        .eq('user_id', FAY)
        .maybeSingle()
      if (existing) {
        await sb
          .from('post_likes')
          .delete()
          .eq('post_id', POSTS[1])
          .eq('user_id', FAY)
        // re-like for stable demo state
        await sb.from('post_likes').insert({
          post_id: POSTS[1],
          user_id: FAY,
        })
        return [{ liked: true }]
      }
      await sb.from('post_likes').insert({ post_id: POSTS[1], user_id: FAY })
      return [{ liked: true }]
    },
  )
  ok('like toggle', JSON.stringify(data))
}

async function demoView() {
  const data = await rpcOrTable(
    sb,
    'record_post_view',
    { p_post_id: POSTS[2], p_user_id: FAY },
    async () => {
      await sb.from('post_views').upsert({
        post_id: POSTS[2],
        user_id: FAY,
        viewed_at: new Date().toISOString(),
      })
      const { count } = await sb
        .from('post_views')
        .select('*', { count: 'exact', head: true })
        .eq('post_id', POSTS[2])
      return [{ view_count: count }]
    },
  )
  ok('record view', JSON.stringify(data))
}

async function demoComment() {
  const data = await rpcOrTable(
    sb,
    'add_post_comment',
    {
      p_post_id: POSTS[3],
      p_user_id: FAY,
      p_body: `Demo comment ${new Date().toISOString().slice(11, 19)}`,
    },
    async () => {
      const { data: row, error } = await sb
        .from('post_comments')
        .insert({
          post_id: POSTS[3],
          author_id: FAY,
          body: `Demo comment ${new Date().toISOString().slice(11, 19)}`,
        })
        .select()
        .single()
      if (error) throw error
      return row
    },
  )
  ok('add comment', data?.id || data?.body || 'ok')
}

async function demoFollow() {
  await rpcOrTable(
    sb,
    'follow_user',
    { p_follower_id: FAY, p_following_id: MILA },
    async () => {
      await sb.from('follows').upsert({
        follower_id: FAY,
        following_id: MILA,
      })
    },
  )
  ok('follow Mila')

  await rpcOrTable(
    sb,
    'unfollow_user',
    { p_follower_id: FAY, p_following_id: NOAH },
    async () => {
      await sb
        .from('follows')
        .delete()
        .eq('follower_id', FAY)
        .eq('following_id', NOAH)
    },
  )
  // restore follow for seed consistency
  await sb.from('follows').upsert({
    follower_id: FAY,
    following_id: NOAH,
  })
  ok('unfollow/follow Noah cycle')
}

async function demoProfile() {
  const data = await rpcOrTable(
    sb,
    'update_profile',
    {
      p_user_id: FAY,
      p_display_name: 'Fay',
      p_bio: 'Analog vibes, digitale rollen. Utrecht & onderweg.',
      p_avatar_url: null,
    },
    async () => {
      const { data: row, error } = await sb
        .from('users')
        .update({
          display_name: 'Fay',
          bio: 'Analog vibes, digitale rollen. Utrecht & onderweg.',
        })
        .eq('id', FAY)
        .select()
        .single()
      if (error) throw error
      return row
    },
  )
  ok('update profile', data?.display_name || 'Fay')
}

async function demoSettings() {
  const data = await rpcOrTable(
    sb,
    'update_user_settings',
    {
      p_user_id: FAY,
      p_notifications_enabled: true,
      p_locale: 'nl-NL',
    },
    async () => {
      const { data: row, error } = await sb
        .from('user_settings')
        .upsert({
          user_id: FAY,
          notifications_enabled: true,
          locale: 'nl-NL',
        })
        .select()
        .single()
      if (error) throw error
      return row
    },
  )
  ok('update settings', `notifs=${data?.notifications_enabled}`)
}

async function demoConnection() {
  const data = await rpcOrTable(
    sb,
    'upsert_connection',
    {
      p_user_id: FAY,
      p_provider: 'instagram',
      p_external_username: 'fay.film',
      p_is_active: false,
    },
    async () => {
      const { data: row, error } = await sb
        .from('connections')
        .upsert(
          {
            user_id: FAY,
            provider: 'instagram',
            external_username: 'fay.film',
            is_active: false,
          },
          { onConflict: 'user_id,provider' },
        )
        .select()
        .single()
      if (error) throw error
      return row
    },
  )
  ok('upsert connection', data?.provider || 'instagram')
}

async function demoProfileBundle() {
  const data = await rpcOrTable(
    sb,
    'get_profile_bundle',
    { p_user_id: FAY },
    async () => {
      const { data: user } = await sb
        .from('users')
        .select('*')
        .eq('id', FAY)
        .single()
      const { count: followers } = await sb
        .from('follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', FAY)
      return { user, followers }
    },
  )
  const name = data?.user?.display_name || data?.display_name
  ok('get profile bundle', name || JSON.stringify(data)?.slice(0, 60))
}

async function demoCreatePost() {
  const { data: photo } = await sb
    .from('photos')
    .select('id')
    .eq('owner_id', FAY)
    .limit(1)
    .maybeSingle()
  if (!photo) {
    ok('create post', 'skipped (no Fay photo)')
    return
  }
  const data = await rpcOrTable(
    sb,
    'create_post',
    {
      p_author_id: FAY,
      p_photo_id: photo.id,
      p_caption: 'Demo post',
      p_location: 'Demo',
      p_shared_via: null,
    },
    async () => {
      const { data: row, error } = await sb
        .from('posts')
        .insert({
          author_id: FAY,
          photo_id: photo.id,
          caption: 'Demo post',
          location: 'Demo',
        })
        .select()
        .single()
      if (error) throw error
      // cleanup demo post
      await sb.from('posts').delete().eq('id', row.id)
      return row
    },
  )
  // cleanup if RPC created one
  if (data?.id) {
    await sb.from('posts').delete().eq('id', data.id)
  }
  ok('create post', data?.id || 'ok')
}

async function main() {
  console.log('Demo interactions…')
  await demoLike()
  await demoView()
  await demoComment()
  await demoFollow()
  await demoProfile()
  await demoSettings()
  await demoConnection()
  await demoProfileBundle()
  await demoCreatePost()
  console.log('All interaction scripts OK.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
