/**
 * Shared Supabase admin client for Vercel serverless routes.
 * Uses SUPABASE_SERVICE_ROLE_KEY (server-only) — never VITE_*.
 */
import { createClient } from '@supabase/supabase-js'

export const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'
export const CAM_FAY = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'

export function adminClient() {
  const url =
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    'https://wwwxjycoiqfmsglvrwzo.supabase.co'
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY ontbreekt op Vercel')
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function readJson(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body)
      return
    }
    let raw = ''
    req.on('data', (c) => {
      raw += c
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (e) {
        reject(e)
      }
    })
    req.on('error', reject)
  })
}

export function send(res, status, body) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}
