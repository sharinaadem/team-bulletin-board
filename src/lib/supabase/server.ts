// src/lib/supabase/server.ts
// Server-side Supabase client for Server Components and Route Handlers.
// Reads & writes the session cookie via the Next.js `cookies()` API.
// NEVER used on the client — it imports 'next/headers'.

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database'

// Standard server client — uses the anon key, respects RLS.
// Use this in Server Components and Route Handlers for user-scoped queries.
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // setAll can be called from a Server Component where cookies
            // are read-only. The middleware handles refresh in that case.
          }
        },
      },
    }
  )
}

// ---------------------------------------------------------------------------
// Service role client — bypasses RLS entirely.
// Use ONLY in Route Handlers for privileged writes (audit log, admin ops).
// NEVER expose the service role key to the browser.
// ---------------------------------------------------------------------------
export function createServiceClient() {
  // Validate the key is present at call time, not just import time.
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!serviceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set')
  }

  // The service role client doesn't need cookie management — it authenticates
  // via the secret key, not via the user's session.
  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey,
    {
      cookies: {
        getAll() { return [] },
        setAll() { /* no-op */ },
      },
      auth: {
        // Prevent the service client from ever trying to persist a session
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  )
}
