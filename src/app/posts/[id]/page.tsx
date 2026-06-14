// src/app/posts/[id]/page.tsx
// Single post view.
// Readers: read-only.
// Writers: read + edit/status controls if they own the post.
// Admins: read + edit/status/delete controls on any post.

import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUserWithProfile, canEditPost, AuthError } from '@/lib/auth/guards'
import Nav from '@/components/Nav'
import PostEditor from './PostEditor'
import type { PostWithAuthor } from '@/types/database'

interface PostPageProps {
  params: Promise<{ id: string }>
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export default async function PostPage({ params }: PostPageProps) {
  const { id } = await params

  // Auth
  let profile
  try {
    const result = await getCurrentUserWithProfile()
    profile = result.profile
  } catch (err) {
    if (err instanceof AuthError) redirect('/login')
    redirect('/login')
  }

  const supabase = await createClient()

  const { data: post, error } = await supabase
    .from('posts')
    .select('*, profiles(display_name, role)')
    .eq('id', id)
    .single()

  if (error || !post) notFound()

  const typedPost = post as PostWithAuthor

  // Readers cannot see non-published posts they don't own
  if (
    typedPost.status !== 'published' &&
    profile.role === 'reader'
  ) {
    notFound()
  }

  const userCanEdit = canEditPost(profile, typedPost.author_id)
  const isAdmin = profile.role === 'admin'

  // Generate page title dynamically
  const pageTitle = typedPost.title

  return (
    <div className="min-h-screen">
      <Nav profile={profile} />

      <main className="max-w-2xl mx-auto px-4 py-10">
        {/* Back link */}
        <a
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors mb-8"
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
            <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Back to feed
        </a>

        <article>
          {/* Status + meta row */}
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <span className={`status-${typedPost.status}`}>{typedPost.status}</span>
            <span className="text-slate-600 text-xs">
              by {typedPost.profiles.display_name}
            </span>
            <span className="text-slate-600 text-xs">·</span>
            <span className="text-slate-600 text-xs">
              {typedPost.published_at
                ? `Published ${formatDate(typedPost.published_at)}`
                : `Created ${formatDate(typedPost.created_at)}`}
            </span>
            {typedPost.updated_at !== typedPost.created_at && (
              <>
                <span className="text-slate-600 text-xs">·</span>
                <span className="text-slate-600 text-xs">
                  Edited {formatDate(typedPost.updated_at)}
                </span>
              </>
            )}
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold tracking-tight text-slate-100 mb-6 leading-tight">
            {pageTitle}
          </h1>

          {/* Body */}
          <div className="prose-custom">
            {typedPost.body.split('\n').map((paragraph, i) =>
              paragraph.trim() === '' ? (
                <div key={i} className="h-4" />
              ) : (
                <p key={i} className="text-slate-300 leading-relaxed text-[15px] mb-4">
                  {paragraph}
                </p>
              )
            )}
          </div>
        </article>

        {/* Edit controls — only shown if user can edit */}
        {userCanEdit && (
          <PostEditor post={typedPost} isAdmin={isAdmin} />
        )}
      </main>
    </div>
  )
}
