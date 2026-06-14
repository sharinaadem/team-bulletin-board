'use client'
// src/app/posts/[id]/PostEditor.tsx
// Client component — handles editing, status changes, and deletion.
// Only rendered when the current user can edit the post.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { PostRow, PostStatus } from '@/types/database'

interface PostEditorProps {
  post: PostRow
  isAdmin: boolean
}

const STATUS_TRANSITIONS: Record<PostStatus, { label: string; next: PostStatus }[]> = {
  draft: [{ label: 'Publish', next: 'published' }, { label: 'Archive', next: 'archived' }],
  published: [{ label: 'Unpublish', next: 'draft' }, { label: 'Archive', next: 'archived' }],
  archived: [{ label: 'Restore to draft', next: 'draft' }],
}

export default function PostEditor({ post, isAdmin }: PostEditorProps) {
  const router = useRouter()

  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(post.title)
  const [body, setBody] = useState(post.body)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  async function handleSave() {
    setError(null)
    if (title.trim().length === 0) { setError('Title cannot be empty.'); return }
    if (body.trim().length === 0)  { setError('Body cannot be empty.'); return }

    setSaving(true)
    const res = await fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title.trim(), body: body.trim() }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to save.')
      setSaving(false)
      return
    }

    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  async function handleStatusChange(next: PostStatus) {
    setSaving(true)
    setError(null)
    const res = await fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: next }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to update status.')
    }

    setSaving(false)
    router.refresh()
  }

  async function handleDelete() {
    if (!confirmDelete) { setConfirmDelete(true); return }

    setDeleting(true)
    const res = await fetch(`/api/posts/${post.id}`, { method: 'DELETE' })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to delete.')
      setDeleting(false)
      setConfirmDelete(false)
      return
    }

    router.push('/')
    router.refresh()
  }

  const transitions = STATUS_TRANSITIONS[post.status]

  return (
    <div className="mt-8 border-t border-surface-border pt-6 flex flex-col gap-4">
      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {editing ? (
        /* ── Edit mode ─────────────────────────────────────────── */
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={255}
              className="input font-medium"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Body</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={14}
              className="input resize-y font-mono text-sm leading-relaxed"
            />
          </div>

          <div className="flex gap-3">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              onClick={() => { setEditing(false); setTitle(post.title); setBody(post.body); setError(null) }}
              disabled={saving}
              className="btn-ghost"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        /* ── View mode controls ─────────────────────────────────── */
        <div className="flex flex-wrap items-center gap-3">
          {/* Edit button */}
          <button onClick={() => setEditing(true)} className="btn-ghost">
            Edit
          </button>

          {/* Status transitions */}
          {transitions.map(({ label, next }) => (
            <button
              key={next}
              onClick={() => handleStatusChange(next)}
              disabled={saving}
              className={
                next === 'published'
                  ? 'btn-primary'
                  : 'btn-ghost'
              }
            >
              {saving ? '…' : label}
            </button>
          ))}

          {/* Delete — admin only */}
          {isAdmin && (
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="btn-danger ml-auto"
            >
              {deleting
                ? 'Deleting…'
                : confirmDelete
                ? 'Click again to confirm'
                : 'Delete post'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
