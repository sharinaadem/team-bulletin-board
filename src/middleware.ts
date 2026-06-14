// src/middleware.ts
// Runs on every matched request.
// Responsibilities:
//   1. Refresh the Supabase session token if it has expired.
//   2. Redirect unauthenticated users to /login.
//   3. Redirect authenticated users away from /login.

import { NextResponse, type NextRequest } from 'next/server'
import { createMiddlewareClient } from '@/lib/supabase/middleware'

// Routes that are accessible without a session
const PUBLIC_ROUTES = ['/login', '/auth/callback']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Pass through Next.js internals and static files
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Create a response object we can mutate (for cookie writes)
  const response = NextResponse.next({
    request: { headers: request.headers },
  })

  // Create the middleware Supabase client — this also refreshes the session
  // token if it has expired and writes the new cookie to `response`.
  const supabase = createMiddlewareClient(request, response)

  // IMPORTANT: always call getUser() (not getSession()) in middleware.
  // getSession() reads from the cookie without revalidating against Supabase;
  // getUser() makes a network call to verify the JWT is still valid.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isPublicRoute = PUBLIC_ROUTES.some((route) =>
    pathname.startsWith(route)
  )

  // Unauthenticated request to a protected route → redirect to login
  if (!user && !isPublicRoute) {
    const loginUrl = new URL('/login', request.url)
    // Preserve the intended destination so we can redirect back after login
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Authenticated user hitting /login → send to home
  if (user && pathname === '/login') {
    return NextResponse.redirect(new URL('/', request.url))
  }

  return response
}

export const config = {
  // Match everything except Next.js internals and static assets
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
