import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

if (!url || !anon) {
  console.warn(
    'Supabase env ontbreekt. Zet VITE_SUPABASE_URL en VITE_SUPABASE_ANON_KEY in .env.local',
  )
}

export const supabase = createClient(
  url ?? 'https://wwwxjycoiqfmsglvrwzo.supabase.co',
  anon ?? '',
)

/** Fay — huidige prototype-user (seed) */
export const CURRENT_USER_ID = '11111111-1111-1111-1111-111111111111'
