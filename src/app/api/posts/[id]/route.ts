// src/app/api/posts/[id]/route.ts
// GET    /api/posts/[id] — fetch a single post
// PATCH  /api/posts/[id] — update title, body, or status (with audit log)
// DELETE /api/posts/[id] — admin only hard delete (with audit log)

import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { requireAuth, requireAdmin, canEditPost, AuthError } from '@/lib/auth/guards'
import type { PostUpdate, AuditDiff, AuditAction, PostStatus } from '@/types/database'

interface RouteContext {
  params: Promise<{ id: string }>
}

// ---------------------------------------------------------------------------
// GET /api/posts/[id]
// ---------------------------------------------------------------------------
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params

  try {
    await requireAuth()
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }

  const supabase = await createClient()

  const { data: post, error } = await supabase
    .from('posts')
    .select('*, profiles(display_name, role)')
    .eq('id', id)
    .single()

  if (error || !post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  }

  return NextResponse.json({ post })
}

// ---------------------------------------------------------------------------
// PATCH /api/posts/[id]
// ---------------------------------------------------------------------------
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const { id } = await params

  let userId: string
  let profile
  try {
    const result = await requireAuth()
    userId = result.userId
    profile = result.profile
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }

  // Fetch current post to diff against and check ownership
  const supabase = await createClient()

  const { data: existing, error: fetchError } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .single()

  if (fetchError || !existing) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  }

  // Check edit permission
  if (!canEditPost(profile, existing.author_id)) {
    return NextResponse.json(
      { error: 'You do not have permission to edit this post' },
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

  const updates = body as Record<string, unknown>

  // Build the update payload — only allow known fields
  const patch: PostUpdate = {}
  if (typeof updates.title === 'string') patch.title = updates.title.trim()
  if (typeof updates.body === 'string') patch.body = updates.body.trim()
  if (typeof updates.status === 'string') {
    const validStatuses: PostStatus[] = ['draft', 'published', 'archived']
    if (!validStatuses.includes(updates.status as PostStatus)) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 })
    }
    patch.status = updates.status as PostStatus
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 })
  }

  // Apply the update
  const { data: updated, error: updateError } = await supabase
    .from('posts')
    .update(patch)
    .eq('id', id)
    .select()
    .single()

  if (updateError || !updated) {
    console.error('Post update error:', updateError?.message)
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 })
  }

  // Determine audit action
  let action: AuditAction = 'updated'
  if (patch.status && patch.status !== existing.status) {
    if (patch.status === 'published') action = 'published'
    else if (existing.status === 'published') action = 'unpublished'
  }

  // Build diff — only changed fields
  const beforeFields: Partial<typeof existing> = {}
  const afterFields: Partial<typeof updated> = {}

  for (const key of Object.keys(patch) as (keyof PostUpdate)[]) {
    if (existing[key] !== updated[key]) {
      // @ts-expect-error dynamic key access
      beforeFields[key] = existing[key]
      // @ts-expect-error dynamic key access
      afterFields[key] = updated[key]
    }
  }

  const diff: AuditDiff = { before: beforeFields, after: afterFields }

  // Write audit log
  try {
    const serviceClient = createServiceClient()
    const { error: auditError } = await serviceClient
      .from('post_audit_log')
      .insert({ post_id: id, actor_id: userId, action, diff })

    if (auditError) {
      console.error('Audit log error:', auditError.message)
    }
  } catch (err) {
    console.error('Service client error:', err)
  }

  return NextResponse.json({ post: updated })
}

// ---------------------------------------------------------------------------
// DELETE /api/posts/[id] — admin only
// ---------------------------------------------------------------------------
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params

  let userId: string
  try {
    const result = await requireAdmin()
    userId = result.userId
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }

  const supabase = await createClient()

  // Fetch before deleting so we can write a meaningful audit diff
  const { data: existing } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .single()

  const { error: deleteError } = await supabase
    .from('posts')
    .delete()
    .eq('id', id)

  if (deleteError) {
    console.error('Post delete error:', deleteError.message)
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 })
  }

  // Audit log — CASCADE will delete audit rows when post is deleted,
  // but we write this entry first so there's a record before the cascade.
  if (existing) {
    try {
      const serviceClient = createServiceClient()
      const diff: AuditDiff = {
        before: { title: existing.title, status: existing.status },
        after: {},
      }
      await serviceClient
        .from('post_audit_log')
        .insert({ post_id: id, actor_id: userId, action: 'deleted', diff })
    } catch (err) {
      console.error('Audit log error on delete:', err)
    }
  }

  return NextResponse.json({ success: true })
}
