'use client'
// src/app/posts/new/NewPostForm.tsx
// Client component — handles form state, validation, and API call.

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewPostForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (title.trim().length === 0) {
      setError('Title is required.')
      return
    }
    if (body.trim().length === 0) {
      setError('Body is required.')
      return
    }

    setSubmitting(true)

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), body: body.trim() }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Something went wrong.')
        setSubmitting(false)
        return
      }

      // Redirect to the new post's page
      router.push(`/posts/${data.post.id}`)
      router.refresh()
    } catch {
      setError('Network error — please try again.')
      setSubmitting(false)
    }
  }

  const charCount = body.length

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Error banner */}
      {error && (
        <div className="px-4 py-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What's the announcement?"
          maxLength={255}
          className="input text-base font-medium"
          disabled={submitting}
          autoFocus
        />
        <span className="text-xs text-slate-600 text-right">
          {title.length}/255
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="body" className="text-xs font-medium text-slate-400 uppercase tracking-wider">
          Body
        </label>
        <textarea
          id="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write the full announcement here…"
          rows={12}
          className="input resize-y font-mono text-sm leading-relaxed"
          disabled={submitting}
        />
        <span className="text-xs text-slate-600 text-right">
          {charCount} {charCount === 1 ? 'character' : 'characters'}
        </span>
      </div>

      {/* Info note */}
      <p className="text-xs text-slate-600 -mt-1">
        Posts are saved as <span className="text-slate-500 font-mono">draft</span> by default.
        You can publish from the post page after reviewing.
      </p>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="btn-primary"
        >
          {submitting ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving…
            </>
          ) : (
            'Save draft'
          )}
        </button>

        <button
          type="button"
          onClick={() => router.back()}
          disabled={submitting}
          className="btn-ghost"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
