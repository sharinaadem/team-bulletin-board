// src/app/auth/signout/route.ts
// POST-only route to sign the user out.
// Using POST (not GET) prevents CSRF via prefetch or image tags.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  // Sign out invalidates the Supabase session server-side and
  // clears the httpOnly session cookie via the SSR client.
  await supabase.auth.signOut()

  return NextResponse.redirect(new URL('/login', request.url), {
    status: 302,
  })
}
