// src/app/api/posts/route.ts
// POST /api/posts — create a new post (writer + admin only)
// Also writes a 'created' row to post_audit_log via the service role client.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { requireWriter, AuthError } from '@/lib/auth/guards'
import type { PostInsert, AuditDiff } from '@/types/database'

export async function POST(request: NextRequest) {
  // 1. Auth guard — must be writer or admin
  let userId: string
  try {
    const result = await requireWriter()
    userId = result.userId
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status })
    }
    return NextResponse.json({ error: 'Unexpected error' }, { status: 500 })
  }

  // 2. Parse and validate request body
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as Record<string, unknown>).title !== 'string' ||
    typeof (body as Record<string, unknown>).body !== 'string'
  ) {
    return NextResponse.json(
      { error: 'title and body are required strings' },
      { status: 400 }
    )
  }

  const { title, body: postBody } = body as { title: string; body: string }

  if (title.trim().length === 0) {
    return NextResponse.json({ error: 'title cannot be empty' }, { status: 400 })
  }
  if (postBody.trim().length === 0) {
    return NextResponse.json({ error: 'body cannot be empty' }, { status: 400 })
  }

  // 3. Insert the post using the user-scoped client (respects RLS)
  const supabase = await createClient()

  const postInsert: PostInsert = {
    author_id: userId,
    title: title.trim(),
    body: postBody.trim(),
    status: 'draft', // always starts as draft
  }

  const { data: post, error: insertError } = await supabase
    .from('posts')
    .insert(postInsert)
    .select()
    .single()

  if (insertError || !post) {
    console.error('Post insert error:', insertError?.message)
    return NextResponse.json(
      { error: 'Failed to create post' },
      { status: 500 }
    )
  }

  // 4. Write audit log using the service role client (bypasses RLS)
  // The audit log policy only allows server-side inserts — service role
  // is the correct client here.
  try {
    const serviceClient = createServiceClient()

    const diff: AuditDiff = {
      before: {}, // no prior state for 'created'
      after: {
        title: post.title,
        body: post.body,
        status: post.status,
      },
    }

    const { error: auditError } = await serviceClient
      .from('post_audit_log')
      .insert({
        post_id: post.id,
        actor_id: userId,
        action: 'created',
        diff,
      })

    if (auditError) {
      // Audit failure is non-fatal — the post was created successfully.
      // Log it server-side but don't fail the request.
      console.error('Audit log insert error:', auditError.message)
    }
  } catch (err) {
    console.error('Service client error:', err)
  }

  return NextResponse.json({ post }, { status: 201 })
}
