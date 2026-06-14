// src/components/Nav.tsx
// Top navigation bar — shown on all authenticated pages.
// Server component: reads profile from props (already fetched by page).

import Link from 'next/link'
import type { ProfileRow } from '@/types/database'
import { isWriterOrAbove, isAdminRole } from '@/lib/auth/guards'

interface NavProps {
  profile: ProfileRow
}

export default function Nav({ profile }: NavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-surface-border bg-surface/80 backdrop-blur-sm">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Wordmark */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" aria-hidden>
              <rect x="2" y="2" width="5" height="5" rx="1" fill="white" />
              <rect x="9" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.5" />
              <rect x="2" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.5" />
              <rect x="9" y="9" width="5" height="5" rx="1" fill="white" />
            </svg>
          </div>
          <span className="font-semibold text-sm tracking-tight">Bulletin</span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {isWriterOrAbove(profile.role) && (
            <Link href="/posts/new" className="btn-ghost text-xs py-1.5 px-3">
              + New post
            </Link>
          )}
          {isAdminRole(profile.role) && (
            <Link href="/admin" className="btn-ghost text-xs py-1.5 px-3">
              Admin
            </Link>
          )}
        </nav>

        {/* User info + sign out */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs text-slate-500">{profile.display_name}</span>
            <span className={`role-${profile.role}`}>{profile.role}</span>
          </div>
          {/* Sign out via POST form to prevent CSRF */}
          <form action="/auth/signout" method="POST">
            <button type="submit" className="btn-ghost text-xs py-1.5 px-3">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
