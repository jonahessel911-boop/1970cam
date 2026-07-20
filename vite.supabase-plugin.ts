/**
 * Dev-only Supabase proxy: service role stays on the server (Vite),
 * never in the browser bundle. Client calls /api/app-bootstrap etc.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Plugin, Connect } from 'vite'
import type { ServerResponse } from 'node:http'

const root = path.dirname(fileURLToPath(import.meta.url))

function loadEnvLocal(): Record<string, string> {
  const envPath = path.join(root, '.env.local')
  if (!fs.existsSync(envPath)) return {}
  const out: Record<string, string> = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i < 0) continue
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim()
  }
  return out
}

function adminClient(): SupabaseClient {
  const env = loadEnvLocal()
  const url = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key =
    env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function readBody(req: Connect.IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(Buffer.from(c))
  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'
const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

async function bootstrap(sb: SupabaseClient) {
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

  return {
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
  }
}

export function supabaseDevPlugin(): Plugin {
  return {
    name: 'supabase-dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()

        try {
          const sb = adminClient()
          const url = new URL(req.url, 'http://localhost')

          if (url.pathname === '/api/app-bootstrap' && req.method === 'GET') {
            const data = await bootstrap(sb)
            return sendJson(res, 200, data)
          }

          if (url.pathname === '/api/wifi-networks' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              ssid: string
              passwordHash: string
              passwordAlgo: string
            }
            const { data, error } = await sb
              .from('wifi_networks')
              .upsert(
                {
                  user_id: CURRENT_USER_ID,
                  camera_id: CAM_FAY,
                  ssid: body.ssid,
                  password_hash: body.passwordHash,
                  password_algo: body.passwordAlgo || 'sha256-proto',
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
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          if (url.pathname === '/api/posts' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              photoId: string
              caption?: string
              location?: string
            }
            const { data, error } = await sb
              .from('posts')
              .insert({
                author_id: CURRENT_USER_ID,
                photo_id: body.photoId,
                caption: body.caption ?? '',
                location: body.location ?? '',
              })
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          if (url.pathname === '/api/post-likes' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              postId: string
              liked: boolean
            }
            if (body.liked) {
              const { error } = await sb.from('post_likes').upsert({
                post_id: body.postId,
                user_id: CURRENT_USER_ID,
              })
              if (error) return sendJson(res, 400, { error: error.message })
            } else {
              const { error } = await sb
                .from('post_likes')
                .delete()
                .eq('post_id', body.postId)
                .eq('user_id', CURRENT_USER_ID)
              if (error) return sendJson(res, 400, { error: error.message })
            }
            return sendJson(res, 200, { ok: true })
          }

          if (url.pathname === '/api/post-comments' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              postId: string
              body: string
            }
            const { data, error } = await sb
              .from('post_comments')
              .insert({
                post_id: body.postId,
                author_id: CURRENT_USER_ID,
                body: body.body,
              })
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          if (url.pathname === '/api/post-views' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as { postId: string }
            const { error } = await sb.from('post_views').upsert({
              post_id: body.postId,
              user_id: CURRENT_USER_ID,
              viewed_at: new Date().toISOString(),
            })
            if (error) return sendJson(res, 400, { error: error.message })
            const { count } = await sb
              .from('post_views')
              .select('*', { count: 'exact', head: true })
              .eq('post_id', body.postId)
            return sendJson(res, 200, { viewCount: count ?? 0 })
          }

          if (url.pathname === '/api/follows' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              userId: string
              follow: boolean
            }
            if (body.follow) {
              const { error } = await sb.from('follows').upsert({
                follower_id: CURRENT_USER_ID,
                following_id: body.userId,
              })
              if (error) return sendJson(res, 400, { error: error.message })
            } else {
              const { error } = await sb
                .from('follows')
                .delete()
                .eq('follower_id', CURRENT_USER_ID)
                .eq('following_id', body.userId)
              if (error) return sendJson(res, 400, { error: error.message })
            }
            return sendJson(res, 200, { ok: true })
          }

          if (url.pathname === '/api/settings' && req.method === 'PATCH') {
            const body = JSON.parse(await readBody(req)) as {
              notificationsEnabled?: boolean
              locale?: string
            }
            const { data, error } = await sb
              .from('user_settings')
              .upsert({
                user_id: CURRENT_USER_ID,
                notifications_enabled: body.notificationsEnabled ?? true,
                locale: body.locale ?? 'nl-NL',
              })
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          if (url.pathname === '/api/connections' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              provider: string
              externalUsername?: string
              isActive: boolean
            }
            const { data, error } = await sb
              .from('connections')
              .upsert(
                {
                  user_id: CURRENT_USER_ID,
                  provider: body.provider,
                  external_username: body.externalUsername ?? null,
                  is_active: body.isActive,
                  revoked_at: body.isActive ? null : new Date().toISOString(),
                },
                { onConflict: 'user_id,provider' },
              )
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          if (
            url.pathname.startsWith('/api/profiles/') &&
            req.method === 'GET'
          ) {
            const userId = url.pathname.replace('/api/profiles/', '')
            const { data: rpcData, error: rpcErr } = await sb.rpc(
              'get_profile_bundle',
              { p_user_id: userId },
            )
            if (!rpcErr && rpcData) return sendJson(res, 200, rpcData)

            const { data: user, error } = await sb
              .from('users')
              .select('*')
              .eq('id', userId)
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            const [{ data: camera }, { count: followers }, { count: following }] =
              await Promise.all([
                sb.from('cameras').select('*').eq('user_id', userId).maybeSingle(),
                sb
                  .from('follows')
                  .select('*', { count: 'exact', head: true })
                  .eq('following_id', userId),
                sb
                  .from('follows')
                  .select('*', { count: 'exact', head: true })
                  .eq('follower_id', userId),
              ])
            const [{ data: settings }, { data: connections }, { data: wifi }] =
              await Promise.all([
                sb
                  .from('user_settings')
                  .select('*')
                  .eq('user_id', userId)
                  .maybeSingle(),
                sb.from('connections').select('*').eq('user_id', userId),
                sb.from('wifi_networks').select('*').eq('user_id', userId),
              ])
            return sendJson(res, 200, {
              user,
              camera,
              followers: followers ?? 0,
              following: following ?? 0,
              settings,
              connections: connections ?? [],
              wifi_networks: wifi ?? [],
            })
          }

          if (url.pathname === '/api/collections' && req.method === 'POST') {
            const body = JSON.parse(await readBody(req)) as {
              title: string
              photoIds: string[]
            }
            const { data: col, error } = await sb
              .from('collections')
              .insert({
                owner_id: CURRENT_USER_ID,
                title: body.title,
              })
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            if (body.photoIds.length) {
              const { error: cpErr } = await sb.from('collection_photos').insert(
                body.photoIds.map((photo_id, position) => ({
                  collection_id: col.id,
                  photo_id,
                  position,
                })),
              )
              if (cpErr) return sendJson(res, 400, { error: cpErr.message })
            }
            return sendJson(res, 200, col)
          }

          if (url.pathname === '/api/users/me' && req.method === 'PATCH') {
            const body = JSON.parse(await readBody(req)) as {
              avatarUrl?: string | null
              bio?: string
              displayName?: string
            }
            const patch: Record<string, unknown> = {}
            if (body.avatarUrl !== undefined) patch.avatar_url = body.avatarUrl
            if (body.bio !== undefined) patch.bio = body.bio
            if (body.displayName !== undefined) patch.display_name = body.displayName
            const { data, error } = await sb
              .from('users')
              .update(patch)
              .eq('id', CURRENT_USER_ID)
              .select()
              .single()
            if (error) return sendJson(res, 400, { error: error.message })
            return sendJson(res, 200, data)
          }

          return next()
        } catch (e) {
          return sendJson(res, 500, {
            error: e instanceof Error ? e.message : String(e),
          })
        }
      })
    },
  }
}
