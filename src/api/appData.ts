import type {
  Collection,
  Comment,
  CameraDevice,
  PairedNetwork,
  Person,
  Photo,
  Post,
  UserProfile,
} from '../data'
import { CURRENT_USER_ID } from '../lib/supabase'

export type BootstrapRaw = {
  currentUserId: string
  users: Array<{
    id: string
    email: string
    display_name: string
    bio: string
    avatar_url: string | null
  }>
  cameras: Array<{
    id: string
    user_id: string
    serial_number: string
    label: string
    activated_at: string
    battery_percent: number
    storage_used_gb: number
    storage_total_gb: number
    is_online: boolean
  }>
  photos: Array<{
    id: string
    owner_id: string
    storage_url: string
    thumb_url: string | null
    date_stamp: string | null
    location_label: string | null
    taken_at: string | null
  }>
  posts: Array<{
    id: string
    author_id: string
    photo_id: string
    caption: string
    location: string
    created_at: string
  }>
  likes: Array<{ post_id: string; user_id: string }>
  comments: Array<{
    id: string
    post_id: string
    author_id: string
    body: string
    created_at: string
  }>
  views: Array<{ post_id: string; user_id: string }>
  collections: Array<{
    id: string
    owner_id: string
    title: string
    created_at: string
  }>
  collectionPhotos: Array<{
    collection_id: string
    photo_id: string
    position: number
  }>
  wifi: Array<{
    id: string
    ssid: string
    password_hash: string
    password_algo: string
    uploads_enabled: boolean
    last_connected_at: string | null
    last_probe_at: string | null
    sync_interval_min: number
    provisioned_at: string | null
    created_at: string
  }>
  follows: Array<{ follower_id: string; following_id: string }>
}

export type AppData = {
  myProfile: UserProfile
  profiles: Record<string, UserProfile>
  people: Record<string, Person>
  posts: Post[]
  collections: Collection[]
  photosById: Record<string, Photo>
  /** Fay's roll = alle gedeelde mock-foto's (zelfde URLs voor elk account) */
  rollPhotos: Photo[]
}

function formatNlDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('nl-NL', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return iso
  }
}

function toPhoto(row: BootstrapRaw['photos'][number]): Photo {
  return {
    id: row.id,
    src: row.storage_url,
    dateStamp: row.date_stamp ?? '',
    location: row.location_label ?? undefined,
  }
}

function buildProfile(
  user: BootstrapRaw['users'][number],
  cameras: BootstrapRaw['cameras'],
  wifi: BootstrapRaw['wifi'],
  follows: BootstrapRaw['follows'],
): UserProfile {
  const userCams = cameras.filter((c) => c.user_id === user.id)
  const cam = userCams[0]
  const isMe = user.id === CURRENT_USER_ID
  const pairedNetworks: PairedNetwork[] = isMe
    ? wifi.map((w) => ({
        ssid: w.ssid,
        pairedAt: formatNlDate(w.created_at),
        uploadsWhenConnected: w.uploads_enabled,
        passwordHash: w.password_hash,
        passwordAlgo:
          w.password_algo === 'argon2id' ? 'argon2id' : 'sha256-proto',
        syncIntervalMinutes: w.sync_interval_min,
        lastProbeAt: w.last_probe_at,
        provisionedToCamera: Boolean(w.provisioned_at),
      }))
    : []
  const active = pairedNetworks[0]

  const cameraDevices: CameraDevice[] = userCams.map((c, i) => {
    const nets = i === 0 && isMe ? pairedNetworks : []
    return {
      id: c.id,
      serialNumber: c.serial_number,
      label: c.label,
      battery: c.battery_percent,
      storageUsed: Number(c.storage_used_gb),
      storageTotal: Number(c.storage_total_gb),
      activatedAt: c.activated_at.slice(0, 10),
      activatedLabel: formatNlDate(c.activated_at),
      currentNetwork: nets[0]?.ssid ?? '',
      pairedNetworks: nets,
      wifiConnected: nets.length > 0,
      pairingCode: c.serial_number,
    }
  })

  return {
    id: user.id,
    name: user.display_name,
    bio: user.bio,
    avatarUrl: user.avatar_url,
    email: user.email,
    cameraNumber: cam?.serial_number ?? '—',
    cameraLabel: cam?.label ?? '1970cam',
    activatedAt: cam?.activated_at?.slice(0, 10) ?? '',
    activatedLabel: cam ? formatNlDate(cam.activated_at) : 'Onbekend',
    currentNetwork: active?.ssid ?? '',
    pairedNetworks,
    battery: cam?.battery_percent ?? 0,
    storageUsed: Number(cam?.storage_used_gb ?? 0),
    storageTotal: Number(cam?.storage_total_gb ?? 128),
    wifiConnected: Boolean(active),
    pairingCode: cam?.serial_number ?? '',
    cameras: cameraDevices,
    followers: follows.filter((f) => f.following_id === user.id).length,
    following: follows.filter((f) => f.follower_id === user.id).length,
  }
}

export function mapBootstrap(raw: BootstrapRaw): AppData {
  const people: Record<string, Person> = {}
  for (const u of raw.users) {
    people[u.id] = {
      id: u.id,
      name: u.display_name,
      avatar: u.avatar_url,
    }
  }

  const photosById: Record<string, Photo> = {}
  for (const p of raw.photos) {
    photosById[p.id] = toPhoto(p)
  }

  const profiles: Record<string, UserProfile> = {}
  for (const u of raw.users) {
    profiles[u.id] = buildProfile(
      u,
      raw.cameras,
      u.id === CURRENT_USER_ID ? raw.wifi : [],
      raw.follows,
    )
  }

  const myProfile =
    profiles[raw.currentUserId] ??
    profiles[CURRENT_USER_ID] ??
    Object.values(profiles)[0]

  if (!myProfile) {
    throw new Error('Geen users in database — run npm run db:seed')
  }

  const likesByPost = new Map<string, string[]>()
  for (const l of raw.likes) {
    const arr = likesByPost.get(l.post_id) ?? []
    arr.push(l.user_id)
    likesByPost.set(l.post_id, arr)
  }

  const commentsByPost = new Map<string, Comment[]>()
  for (const c of raw.comments) {
    const author = people[c.author_id] ?? {
      id: c.author_id,
      name: 'Onbekend',
      avatar: null,
    }
    const arr = commentsByPost.get(c.post_id) ?? []
    arr.push({
      id: c.id,
      author,
      text: c.body,
      timeLabel: formatNlDate(c.created_at),
    })
    commentsByPost.set(c.post_id, arr)
  }

  const viewsByPost = new Map<string, Person[]>()
  for (const v of raw.views) {
    const viewer = people[v.user_id]
    if (!viewer) continue
    const arr = viewsByPost.get(v.post_id) ?? []
    arr.push(viewer)
    viewsByPost.set(v.post_id, arr)
  }

  const posts: Post[] = []
  for (const p of raw.posts) {
    const photo = photosById[p.photo_id]
    const author = people[p.author_id]
    if (!photo || !author) continue
    const likeUsers = likesByPost.get(p.id) ?? []
    const viewedBy = viewsByPost.get(p.id) ?? []
    posts.push({
      id: p.id,
      authorId: p.author_id,
      author: author.name,
      authorAvatar: author.avatar,
      location: p.location,
      caption: p.caption || undefined,
      photo,
      likes: likeUsers.length,
      likedByMe: likeUsers.includes(CURRENT_USER_ID),
      comments: commentsByPost.get(p.id) ?? [],
      views: Math.max(viewedBy.length, likeUsers.length),
      viewedBy,
    })
  }

  const colPhotos = new Map<string, string[]>()
  for (const cp of raw.collectionPhotos) {
    const arr = colPhotos.get(cp.collection_id) ?? []
    arr.push(cp.photo_id)
    colPhotos.set(cp.collection_id, arr)
  }

  const collections: Collection[] = raw.collections.map((c) => {
    const owner = people[c.owner_id]
    const photoIds = colPhotos.get(c.id) ?? []
    return {
      id: c.id,
      title: c.title,
      photoCount: photoIds.length,
      dateLabel: formatNlDate(c.created_at),
      coverIds: photoIds.slice(0, 4),
      photoIds,
      ownerId: c.owner_id,
      ownerName: owner?.name ?? 'Onbekend',
      ownerAvatar: owner?.avatar ?? null,
    }
  })

  // Zelfde mock-foto set voor elk account (gedeelde picsum URLs)
  const rollPhotos = raw.photos.map(toPhoto)

  return {
    myProfile,
    profiles,
    people,
    posts,
    collections,
    photosById,
    rollPhotos,
  }
}

export async function fetchBootstrap(): Promise<AppData> {
  try {
    const res = await fetch('/api/app-bootstrap')
    if (res.ok) {
      const raw = (await res.json()) as BootstrapRaw
      return mapBootstrap(raw)
    }
  } catch {
    // static preview / production zonder Vite plugin → direct anon client
  }

  const { supabase } = await import('../lib/supabase')
  const [
    { data: users, error: uErr },
    { data: cameras },
    { data: photos },
    { data: posts },
    { data: likes },
    { data: comments },
    { data: views },
    { data: collections },
    { data: collectionPhotos },
    { data: wifi },
    { data: follows },
  ] = await Promise.all([
    supabase.from('users').select('*'),
    supabase.from('cameras').select('*'),
    supabase.from('photos').select('*').order('taken_at', { ascending: false }),
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('post_likes').select('*'),
    supabase.from('post_comments').select('*').order('created_at'),
    supabase.from('post_views').select('*'),
    supabase.from('collections').select('*').order('created_at', { ascending: false }),
    supabase.from('collection_photos').select('*').order('position'),
    supabase.from('wifi_networks').select('*').eq('user_id', CURRENT_USER_ID),
    supabase.from('follows').select('*'),
  ])

  if (uErr) throw uErr
  if (!users?.length) {
    throw new Error(
      'Geen data via anon key. Run db/rls.sql in Supabase SQL editor, of gebruik npm run dev.',
    )
  }

  return mapBootstrap({
    currentUserId: CURRENT_USER_ID,
    users,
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
}

/** @deprecated use interactions.ts — kept for App import compatibility */
export {
  saveWifiNetwork,
  createPost as savePost,
  toggleLike as saveLike,
  addComment as saveComment,
  createCollection as saveCollection,
  updateProfile,
  recordView,
  followUser,
  unfollowUser,
  updateSettings,
  upsertConnection,
  getProfileBundle,
} from './interactions'

export async function saveAvatar(avatarUrl: string) {
  const { updateProfile } = await import('./interactions')
  return updateProfile({ avatarUrl })
}
