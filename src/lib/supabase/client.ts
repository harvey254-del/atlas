import { createClient, SupabaseClient } from '@supabase/supabase-js'

function getSupabaseUrl() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!url || url === 'your_supabase_url') {
    return 'https://placeholder.supabase.co'  // safe placeholder for build time
  }
  return url
}

function getAnonKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'
}

function getServiceKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder'
}

// Browser client (respects RLS)
export const supabase = createClient(getSupabaseUrl(), getAnonKey())

// Server client (bypasses RLS — only use in API routes / server actions)
export const supabaseAdmin = createClient(getSupabaseUrl(), getServiceKey(), {
  auth: { autoRefreshToken: false, persistSession: false },
})

export type { SupabaseClient }
