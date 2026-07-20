/**
 * Shared Supabase admin client for local scripts.
 * Requires .env.local: VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
 */
import { createClient } from '@supabase/supabase-js'

export const FAY = '11111111-1111-1111-1111-111111111111'
export const MILA = '22222222-2222-2222-2222-222222222222'
export const NOAH = '33333333-3333-3333-3333-333333333333'

export const POSTS = {
  1: 'b1000001-0001-4001-8001-000000000001',
  2: 'b1000001-0001-4001-8001-000000000002',
  3: 'b1000001-0001-4001-8001-000000000003',
  4: 'b1000001-0001-4001-8001-000000000004',
  5: 'b1000001-0001-4001-8001-000000000005',
  6: 'b1000001-0001-4001-8001-000000000006',
}

export function createAdmin() {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    process.exit(1)
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export async function rpcOrTable(sb, rpcName, args, fallback) {
  const { data, error } = await sb.rpc(rpcName, args)
  if (!error) return data
  // RPC not applied yet → table fallback
  if (fallback) return fallback(error)
  throw error
}
