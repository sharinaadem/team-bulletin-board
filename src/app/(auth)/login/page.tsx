// src/app/(auth)/login/page.tsx
// Public login page. Only shows "Sign in with GitHub".
// The (auth) route group means this page does NOT inherit any auth-required layout.

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import LoginButton from './LoginButton'

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>
}

export const metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: LoginPageProps) {
  // Redirect already-authenticated users to home (belt-and-suspenders over middleware)
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/')

  const params = await searchParams
  const nextPath = params.next ?? '/'
  const error = params.error

  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      {/* Background grid — subtle texture */}
      <div
        className="fixed inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#6366f1 1px, transparent 1px),
                            linear-gradient(90deg, #6366f1 1px, transparent 1px)`,
          backgroundSize: '48px 48px',
        }}
        aria-hidden
      />

      <div className="relative w-full max-w-sm">
        {/* Wordmark */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-4">
            {/* Simple geometric mark */}
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                <rect x="2" y="2" width="5" height="5" rx="1" fill="white" />
                <rect x="9" y="2" width="5" height="5" rx="1" fill="white" fillOpacity="0.5" />
                <rect x="2" y="9" width="5" height="5" rx="1" fill="white" fillOpacity="0.5" />
                <rect x="9" y="9" width="5" height="5" rx="1" fill="white" />
              </svg>
            </div>
            <span className="text-lg font-semibold tracking-tight">Bulletin</span>
          </div>
          <p className="text-slate-500 text-sm">Team announcements, drafts, and discussion.</p>
        </div>

        {/* Card */}
        <div className="card">
          <h1 className="text-base font-semibold mb-1">Sign in to continue</h1>
          <p className="text-slate-500 text-sm mb-6">
            Access requires a GitHub account. Your role is assigned by an admin.
          </p>

          {error && (
            <div className="mb-4 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error === 'auth_failed'
                ? 'Authentication failed. Please try again.'
                : 'Something went wrong. Please try again.'}
            </div>
          )}

          {/* Client component handles the OAuth redirect */}
          <LoginButton nextPath={nextPath} />
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          New accounts start with reader access.
        </p>
      </div>
    </main>
  )
}
