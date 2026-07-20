/**
 * Seed all social interactions + profile-related rows.
 * Usage: npm run db:seed-interactions
 *
 * Covers: likes, views, comments, follows, settings, connections.
 * Safe to re-run (upserts / conflict ignore).
 */
import {
  createAdmin,
  FAY,
  MILA,
  NOAH,
  POSTS,
} from './lib/admin.mjs'

const sb = createAdmin()

async function seedLikes() {
  const rows = [
    { post_id: POSTS[1], user_id: FAY },
    { post_id: POSTS[1], user_id: NOAH },
    { post_id: POSTS[2], user_id: FAY },
    { post_id: POSTS[2], user_id: MILA },
    { post_id: POSTS[3], user_id: MILA },
    { post_id: POSTS[3], user_id: NOAH },
    { post_id: POSTS[4], user_id: FAY },
    { post_id: POSTS[5], user_id: MILA },
    { post_id: POSTS[5], user_id: NOAH },
    { post_id: POSTS[6], user_id: FAY },
  ]
  const { error } = await sb.from('post_likes').upsert(rows, {
    onConflict: 'post_id,user_id',
    ignoreDuplicates: true,
  })
  if (error) throw error
  console.log(`  likes: ${rows.length}`)
}

async function seedViews() {
  const rows = [
    { post_id: POSTS[1], user_id: FAY },
    { post_id: POSTS[1], user_id: MILA },
    { post_id: POSTS[1], user_id: NOAH },
    { post_id: POSTS[2], user_id: FAY },
    { post_id: POSTS[2], user_id: MILA },
    { post_id: POSTS[3], user_id: FAY },
    { post_id: POSTS[3], user_id: NOAH },
    { post_id: POSTS[4], user_id: FAY },
    { post_id: POSTS[4], user_id: MILA },
    { post_id: POSTS[4], user_id: NOAH },
    { post_id: POSTS[5], user_id: MILA },
    { post_id: POSTS[5], user_id: NOAH },
    { post_id: POSTS[6], user_id: FAY },
    { post_id: POSTS[6], user_id: MILA },
  ]
  const { error } = await sb.from('post_views').upsert(rows, {
    onConflict: 'post_id,user_id',
    ignoreDuplicates: true,
  })
  if (error) throw error
  console.log(`  views: ${rows.length}`)
}

async function seedComments() {
  // Clear seed comments for known posts then re-insert (idempotent-ish)
  await sb
    .from('post_comments')
    .delete()
    .in('post_id', Object.values(POSTS))

  const rows = [
    {
      post_id: POSTS[1],
      author_id: NOAH,
      body: 'Die kleuren… pure film.',
    },
    {
      post_id: POSTS[1],
      author_id: FAY,
      body: 'Jordaan light is onverslaanbaar.',
    },
    {
      post_id: POSTS[2],
      author_id: MILA,
      body: 'Zon op film. Perfect.',
    },
    {
      post_id: POSTS[3],
      author_id: MILA,
      body: 'Alfama vibes.',
    },
    {
      post_id: POSTS[4],
      author_id: NOAH,
      body: 'Die schaduwlijn is zo goed.',
    },
    {
      post_id: POSTS[5],
      author_id: MILA,
      body: 'Shot on 1970cam',
    },
    {
      post_id: POSTS[5],
      author_id: NOAH,
      body: 'Thuis voelt als vakantie zo.',
    },
    {
      post_id: POSTS[6],
      author_id: FAY,
      body: 'Parkdag op korrel.',
    },
  ]
  const { error } = await sb.from('post_comments').insert(rows)
  if (error) throw error
  console.log(`  comments: ${rows.length}`)
}

async function seedFollows() {
  const rows = [
    { follower_id: FAY, following_id: MILA },
    { follower_id: FAY, following_id: NOAH },
    { follower_id: MILA, following_id: FAY },
    { follower_id: MILA, following_id: NOAH },
    { follower_id: NOAH, following_id: FAY },
  ]
  const { error } = await sb.from('follows').upsert(rows, {
    onConflict: 'follower_id,following_id',
    ignoreDuplicates: true,
  })
  if (error) throw error
  console.log(`  follows: ${rows.length}`)
}

async function seedSettings() {
  const rows = [
    { user_id: FAY, notifications_enabled: true, locale: 'nl-NL' },
    { user_id: MILA, notifications_enabled: true, locale: 'nl-NL' },
    { user_id: NOAH, notifications_enabled: false, locale: 'nl-NL' },
  ]
  const { error } = await sb.from('user_settings').upsert(rows, {
    onConflict: 'user_id',
  })
  if (error) throw error
  console.log(`  settings: ${rows.length}`)
}

async function seedConnections() {
  const rows = [
    {
      user_id: FAY,
      provider: 'instagram',
      external_username: 'fay.film',
      is_active: false,
    },
    {
      user_id: FAY,
      provider: 'vsco',
      external_username: 'fay1970',
      is_active: false,
    },
    {
      user_id: MILA,
      provider: 'instagram',
      external_username: 'mila.rolls',
      is_active: true,
    },
    {
      user_id: NOAH,
      provider: 'dispocam',
      external_username: 'noah.south',
      is_active: true,
    },
  ]
  const { error } = await sb.from('connections').upsert(rows, {
    onConflict: 'user_id,provider',
  })
  if (error) throw error
  console.log(`  connections: ${rows.length}`)
}

async function main() {
  console.log('Seeding interactions + profile data…')
  await seedFollows()
  await seedLikes()
  await seedViews()
  await seedComments()
  await seedSettings()
  await seedConnections()
  console.log('Done.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
