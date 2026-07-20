/**
 * Seed Supabase with service role (lokaal).
 * Usage: node --env-file=.env.local scripts/seed-supabase.mjs
 *
 * Dezelfde mock-foto URLs worden voor alle accounts hergebruikt.
 */
import { createClient } from '@supabase/supabase-js'

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const sb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const FAY = '11111111-1111-1111-1111-111111111111'
const MILA = '22222222-2222-2222-2222-222222222222'
const NOAH = '33333333-3333-3333-3333-333333333333'
const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const CAM_MILA = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'

/** Zelfde picsum-seeds voor iedereen */
const MOCK_PHOTOS = [
  {
    id: 'a1000001-0001-4001-8001-000000000001',
    url: 'https://picsum.photos/seed/1970cam21/800/1000',
    stamp: "03 05 '26",
    location: 'Amsterdam · Jordaan',
  },
  {
    id: 'a1000001-0001-4001-8001-000000000002',
    url: 'https://picsum.photos/seed/1970cam22/800/1000',
    stamp: "18 04 '26",
    location: 'Marbella · Puerto Banús',
  },
  {
    id: 'a1000001-0001-4001-8001-000000000003',
    url: 'https://picsum.photos/seed/1970cam23/800/1000',
    stamp: "22 03 '26",
    location: 'Lissabon · Alfama',
  },
  {
    id: 'a1000001-0001-4001-8001-000000000004',
    url: 'https://picsum.photos/seed/1970cam24/800/1000',
    stamp: "11 02 '26",
    location: 'Barcelona · El Born',
  },
  {
    id: 'a1000001-0001-4001-8001-000000000005',
    url: 'https://picsum.photos/seed/1970cam25/800/1000',
    stamp: "28 01 '26",
    location: 'Utrecht · Adriaanstraat',
  },
  {
    id: 'a1000001-0001-4001-8001-000000000006',
    url: 'https://picsum.photos/seed/1970cam26/800/1000',
    stamp: "09 01 '26",
    location: 'Amsterdam · Vondelpark',
  },
]

async function main() {
  console.log('Seeding Supabase…')

  // Soft wipe of known seed users' data via cascade by deleting users
  await sb.from('users').delete().in('id', [FAY, MILA, NOAH])

  const { error: uErr } = await sb.from('users').insert([
    {
      id: FAY,
      email: 'fay@example.com',
      password_hash: '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$fay',
      display_name: 'Fay',
      bio: 'Analog vibes, digitale rollen. Utrecht & onderweg.',
      avatar_url: null,
    },
    {
      id: MILA,
      email: 'mila@example.com',
      password_hash: '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$mila',
      display_name: 'Mila',
      bio: 'Straatlicht & ochtendkoffie.',
      avatar_url: 'https://picsum.photos/seed/1970avatar1/200/200',
    },
    {
      id: NOAH,
      email: 'noah@example.com',
      password_hash: '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$noah',
      display_name: 'Noah',
      bio: 'Zuidlicht. Weinig filters, veel film.',
      avatar_url: 'https://picsum.photos/seed/1970avatar2/200/200',
    },
  ])
  if (uErr) throw uErr

  await sb.from('user_settings').insert([
    { user_id: FAY, notifications_enabled: true },
    { user_id: MILA, notifications_enabled: true },
    { user_id: NOAH, notifications_enabled: true },
  ])

  await sb.from('cameras').insert([
    {
      id: CAM_FAY,
      user_id: FAY,
      serial_number: '0047',
      label: '1970cam nº 0047',
      pairing_code_hash: '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$1970-0047-0047',
      activated_at: '2025-11-12T10:00:00Z',
      battery_percent: 78,
      storage_used_gb: 42,
      storage_total_gb: 128,
      is_online: true,
    },
    {
      id: CAM_MILA,
      user_id: MILA,
      serial_number: '0012',
      label: '1970cam nº 0012',
      pairing_code_hash: '$argon2id$v=19$m=65536,t=3,p=4$PLACEHOLDER$1970-0012-0012',
      activated_at: '2025-08-03T10:00:00Z',
      battery_percent: 62,
      storage_used_gb: 28,
      storage_total_gb: 128,
      is_online: true,
    },
  ])

  // Geen wifi_networks — die komen pas na echte lokale koppeling

  await sb.from('connections').insert([
    { user_id: FAY, provider: 'instagram', external_username: 'fay.film', is_active: false },
    { user_id: FAY, provider: 'vsco', external_username: 'fay1970', is_active: false },
  ])

  await sb.from('follows').insert([
    { follower_id: FAY, following_id: MILA },
    { follower_id: MILA, following_id: FAY },
    { follower_id: NOAH, following_id: FAY },
  ])

  // Zelfde 6 mock-foto's, eigendom wisselend (content URLs gelijk)
  const photoRows = MOCK_PHOTOS.map((p, i) => {
    const owner = i % 3 === 0 ? MILA : i % 3 === 1 ? NOAH : FAY
    const camera = owner === FAY ? CAM_FAY : owner === MILA ? CAM_MILA : null
    return {
      id: p.id,
      owner_id: owner,
      camera_id: camera,
      storage_url: p.url,
      thumb_url: p.url,
      date_stamp: p.stamp,
      location_label: p.location,
      taken_at: `2026-0${(i % 5) + 1}-15T12:00:00Z`,
    }
  })
  const { error: phErr } = await sb.from('photos').insert(photoRows)
  if (phErr) throw phErr

  const postRows = MOCK_PHOTOS.map((p, i) => {
    const author = i % 3 === 0 ? MILA : i % 3 === 1 ? NOAH : FAY
    return {
      id: `b1000001-0001-4001-8001-${String(i + 1).padStart(12, '0')}`,
      author_id: author,
      photo_id: p.id,
      caption: '',
      location: p.location,
    }
  })
  const { error: poErr } = await sb.from('posts').insert(postRows)
  if (poErr) throw poErr

  await sb.from('post_likes').insert([
    { post_id: postRows[0].id, user_id: FAY },
    { post_id: postRows[2].id, user_id: MILA },
  ])

  await sb.from('post_comments').insert([
    {
      post_id: postRows[0].id,
      author_id: NOAH,
      body: 'Die kleuren… pure film.',
    },
    {
      post_id: postRows[4].id,
      author_id: MILA,
      body: 'Shot on 1970cam',
    },
  ])

  await sb.from('post_views').insert([
    { post_id: postRows[0].id, user_id: FAY },
    { post_id: postRows[0].id, user_id: NOAH },
    { post_id: postRows[4].id, user_id: MILA },
  ])

  const col1 = 'c1000001-0001-4001-8001-000000000001'
  const col2 = 'c1000001-0001-4001-8001-000000000002'
  await sb.from('collections').insert([
    {
      id: col1,
      owner_id: FAY,
      title: 'Date dinner Adriaanstraat',
      created_at: '2026-01-28T22:00:00Z',
    },
    {
      id: col2,
      owner_id: FAY,
      title: "Marbella '26",
      created_at: '2026-04-18T20:00:00Z',
    },
  ])

  await sb.from('collection_photos').insert([
    { collection_id: col1, photo_id: MOCK_PHOTOS[4].id, position: 0 },
    { collection_id: col1, photo_id: MOCK_PHOTOS[0].id, position: 1 },
    { collection_id: col1, photo_id: MOCK_PHOTOS[5].id, position: 2 },
    { collection_id: col2, photo_id: MOCK_PHOTOS[1].id, position: 0 },
    { collection_id: col2, photo_id: MOCK_PHOTOS[2].id, position: 1 },
    { collection_id: col2, photo_id: MOCK_PHOTOS[3].id, position: 2 },
  ])

  console.log('Seed OK — users, cameras, shared mock photos, posts, collections')
  console.log('Wifi-netwerken: leeg (pas na echte lokale koppeling)')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
