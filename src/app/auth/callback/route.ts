// src/app/auth/callback/route.ts
// OAuth callback route.
// GitHub redirects here after the user authorizes the app.
// Supabase exchanges the `code` query param for a session and sets httpOnly cookies.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)

  const code = searchParams.get('code')
  // Where to send the user after a successful login (defaults to home)
  const next = searchParams.get('next') ?? '/'

  // Validate `next` to prevent open-redirect attacks.
  // Only allow relative paths that start with /.
  const safePath =
    next.startsWith('/') && !next.startsWith('//') ? next : '/'

  if (!code) {
    // No code means something went wrong before reaching our callback
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

  const supabase = await createClient()

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    console.error('Session exchange error:', error.message)
    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
  }

  // Session is now stored in an httpOnly cookie by the @supabase/ssr client.
  // The handle_new_user() DB trigger has already run, creating the profile row.
  return NextResponse.redirect(`${origin}${safePath}`)
}
