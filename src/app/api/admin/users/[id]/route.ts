// src/app/api/admin/users/[id]/route.ts
// PATCH /api/admin/users/[id] — update a user's role (admin only)
// Uses the service role client to bypass RLS on profiles.

import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { requireAdmin, AuthError } from '@/lib/auth/guards'
import type { UserRole } from '@/types/database'

interface RouteContext {
  params: Promise<{ id: string }>
}

const VALID_ROLES: UserRole[] = ['reader', 'writer', 'admin']

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params

  // Only admins can change roles
  let adminId: string
  try {
    const result = await requireAdmin()
    adminId = result.userId
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }

  // Prevent admins from changing their own role via the API
  if (id === adminId) {
    return NextResponse.json(
      { error: 'You cannot change your own role.' },
      { status: 403 }
    )
  }

  // Parse body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { role } = body as Record<string, unknown>

  if (typeof role !== 'string' || !VALID_ROLES.includes(role as UserRole)) {
    return NextResponse.json(
      { error: `role must be one of: ${VALID_ROLES.join(', ')}` },
      { status: 400 }
    )
  }

  // Use service role client — the admin UPDATE RLS policy allows this,
  // but using service role ensures the write always succeeds regardless
  // of how the RLS policies evolve.
  const serviceClient = createServiceClient()

  const { error: updateError } = await serviceClient
    .from('profiles')
    .update({ role: role as UserRole })
    .eq('id', id)

  if (updateError) {
    console.error('Role update error:', updateError.message)
    return NextResponse.json({ error: 'Failed to update role.' }, { status: 500 })
  }

  return NextResponse.json({ success: true, role })
}
