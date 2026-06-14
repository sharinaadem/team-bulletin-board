// src/components/PostCard.tsx
// A single post card shown in the bulletin board feed.
// Server component — no interactivity needed at the list level.

import Link from 'next/link'
import type { PostWithAuthor } from '@/types/database'

interface PostCardProps {
  post: PostWithAuthor
  showStatus?: boolean  // true for writers/admins who see drafts too
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function PostCard({ post, showStatus = false }: PostCardProps) {
  // Truncate body for the card preview
  const preview =
    post.body.length > 180 ? post.body.slice(0, 180).trimEnd() + '…' : post.body

  const dateLabel = post.published_at
    ? `Published ${formatDate(post.published_at)}`
    : `Created ${formatDate(post.created_at)}`

  return (
    <Link
      href={`/posts/${post.id}`}
      className="block card hover:border-accent/40 hover:bg-surface-raised/80 transition-colors group"
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <h2 className="font-semibold text-slate-100 group-hover:text-white transition-colors leading-snug">
          {post.title}
        </h2>
        {showStatus && (
          <span className={`status-${post.status} shrink-0 mt-0.5`}>
            {post.status}
          </span>
        )}
      </div>

      <p className="text-sm text-slate-400 leading-relaxed mb-4">{preview}</p>

      <div className="flex items-center gap-3 text-xs text-slate-600">
        <span>{post.profiles.display_name}</span>
        <span>·</span>
        <span>{dateLabel}</span>
      </div>
    </Link>
  )
}
