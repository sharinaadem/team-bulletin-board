// src/lib/auth/guards.ts
// Server-side role guard helpers.
// Import these in Route Handlers and Server Components to enforce
// minimum role requirements. They throw typed errors that Next.js
// converts to the appropriate HTTP response.

import { createClient } from '@/lib/supabase/server'
import type { UserRole, ProfileRow } from '@/types/database'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

// Role hierarchy: admin > writer > reader
const ROLE_RANK: Record<UserRole, number> = {
  reader: 0,
  writer: 1,
  admin: 2,
}

// ---------------------------------------------------------------------------
// Core: get the current user + their profile in one call
// ---------------------------------------------------------------------------

export async function getCurrentUserWithProfile(): Promise<{
  userId: string
  profile: ProfileRow
}> {
  const supabase = await createClient()

  // Use getUser() — revalidates the JWT against Supabase (not just cookie)
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new AuthError(401, 'Not authenticated')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    // Profile is created by handle_new_user() trigger on signup.
    // If it's missing, something went wrong during signup.
    throw new AuthError(401, 'User profile not found')
  }

  return { userId: user.id, profile }
}

// ---------------------------------------------------------------------------
// requireRole — throws 403 if user's role is below the minimum
// ---------------------------------------------------------------------------

export async function requireRole(minRole: UserRole): Promise<{
  userId: string
  profile: ProfileRow
}> {
  const result = await getCurrentUserWithProfile()
  const { profile } = result

  if (ROLE_RANK[profile.role] < ROLE_RANK[minRole]) {
    throw new AuthError(
      403,
      `Requires role '${minRole}' or higher. Current role: '${profile.role}'`
    )
  }

  return result
}

// ---------------------------------------------------------------------------
// Convenience guards
// ---------------------------------------------------------------------------

/** Requires the user to be authenticated (any role). */
export const requireAuth = () => requireRole('reader')

/** Requires writer or admin. */
export const requireWriter = () => requireRole('writer')

/** Requires admin. */
export const requireAdmin = () => requireRole('admin')

// ---------------------------------------------------------------------------
// canEditPost — checks if a user can edit a specific post
// (own post for writers; any post for admins)
// ---------------------------------------------------------------------------

export function canEditPost(
  profile: ProfileRow,
  postAuthorId: string
): boolean {
  if (profile.role === 'admin') return true
  if (profile.role === 'writer' && profile.id === postAuthorId) return true
  return false
}

// ---------------------------------------------------------------------------
// isAdminRole / isWriterRole — simple boolean helpers for UI rendering
// ---------------------------------------------------------------------------

export function isAdminRole(role: UserRole): boolean {
  return role === 'admin'
}

export function isWriterOrAbove(role: UserRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK['writer']
}
