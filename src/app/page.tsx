// src/app/page.tsx
// Home page — the bulletin board feed.
// Visibility rules (enforced both by RLS and query filters here for clarity):
//   reader → published posts only
//   writer → published posts + their own drafts/archived
//   admin  → all posts from all authors

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUserWithProfile, isWriterOrAbove } from '@/lib/auth/guards'
import Nav from '@/components/Nav'
import PostCard from '@/components/PostCard'
import type { PostWithAuthor } from '@/types/database'

export const metadata = { title: 'Feed' }

export default async function HomePage() {
  // Middleware already guards this route, but we call this to get the profile
  // for rendering the nav and scoping the query.
  let profile
  try {
    const result = await getCurrentUserWithProfile()
    profile = result.profile
  } catch {
    redirect('/login')
  }

  const supabase = await createClient()

  // Build the query — RLS filters server-side too, but we add explicit
  // client-side filters so the intent is clear and testable.
  let query = supabase
    .from('posts')
    .select('*, profiles(display_name, role)')
    .order('created_at', { ascending: false })

  if (profile.role === 'reader') {
    // Readers only see published posts
    query = query.eq('status', 'published')
  } else if (profile.role === 'writer') {
    // Writers see published posts from anyone + their own drafts/archived
    query = query.or(
      `status.eq.published,and(author_id.eq.${profile.id},status.neq.published)`
    )
  }
  // admin: no extra filter — RLS already allows everything

  const { data: posts, error } = await query.returns<PostWithAuthor[]>()

  if (error) {
    console.error('Feed query error:', error.message)
  }

  const feedPosts = posts ?? []
  const showStatus = isWriterOrAbove(profile.role)

  return (
    <div className="min-h-screen">
      <Nav profile={profile} />

      <main className="max-w-4xl mx-auto px-4 py-10">
        {/* Page header */}
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">
              Bulletin Board
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              {profile.role === 'reader'
                ? 'Published announcements from the team.'
                : profile.role === 'writer'
                ? 'Your drafts and all published posts.'
                : 'All posts across all authors.'}
            </p>
          </div>

          {/* Post count badge */}
          {feedPosts.length > 0 && (
            <span className="text-xs font-mono text-slate-600 shrink-0">
              {feedPosts.length} {feedPosts.length === 1 ? 'post' : 'posts'}
            </span>
          )}
        </div>

        {/* Feed */}
        {feedPosts.length === 0 ? (
          <EmptyState role={profile.role} />
        ) : (
          <div className="flex flex-col gap-3">
            {feedPosts.map((post) => (
              <PostCard key={post.id} post={post} showStatus={showStatus} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Empty state — context-aware message per role
// ---------------------------------------------------------------------------
function EmptyState({ role }: { role: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      {/* Grid icon */}
      <div className="w-12 h-12 rounded-xl border border-surface-border flex items-center justify-center mb-4">
        <svg width="20" height="20" viewBox="0 0 16 16" fill="none" aria-hidden>
          <rect x="2" y="2" width="5" height="5" rx="1" stroke="#6366f1" strokeWidth="1.2" />
          <rect x="9" y="2" width="5" height="5" rx="1" stroke="#6366f1" strokeWidth="1.2" strokeOpacity="0.4" />
          <rect x="2" y="9" width="5" height="5" rx="1" stroke="#6366f1" strokeWidth="1.2" strokeOpacity="0.4" />
          <rect x="9" y="9" width="5" height="5" rx="1" stroke="#6366f1" strokeWidth="1.2" />
        </svg>
      </div>
      <p className="text-slate-400 font-medium mb-1">Nothing here yet</p>
      <p className="text-slate-600 text-sm">
        {role === 'reader'
          ? 'Check back when the team publishes something.'
          : role === 'writer'
          ? 'Create your first post using the button above.'
          : 'No posts exist yet. Writers can create the first one.'}
      </p>
    </div>
  )
}
