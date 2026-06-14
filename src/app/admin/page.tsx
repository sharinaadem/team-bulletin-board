// src/app/admin/page.tsx
// Admin-only page: user role management + post audit log.
// Server component — fetches all data server-side.

import { redirect } from 'next/navigation'
import { requireAdmin, AuthError } from '@/lib/auth/guards'
import { createClient } from '@/lib/supabase/server'
import Nav from '@/components/Nav'
import RoleSelector from './RoleSelector'
import type { ProfileRow, AuditLogWithActor } from '@/types/database'

export const metadata = { title: 'Admin' }

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const ACTION_COLORS: Record<string, string> = {
  created:     'text-status-published',
  published:   'text-status-published',
  unpublished: 'text-status-draft',
  updated:     'text-accent-hover',
  deleted:     'text-red-400',
  archived:    'text-status-archived',
}

export default async function AdminPage() {
  let profile
  try {
    const result = await requireAdmin()
    profile = result.profile
  } catch (err) {
    if (err instanceof AuthError && err.status === 403) redirect('/')
    redirect('/login')
  }

  const supabase = await createClient()

  // Fetch all users
  const { data: users, error: usersError } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: true })

  // Fetch audit log — join with actor profile and post title
  const { data: auditLog, error: auditError } = await supabase
    .from('post_audit_log')
    .select('*, profiles(display_name), posts(title)')
    .order('performed_at', { ascending: false })
    .limit(100)

  if (usersError) console.error('Users fetch error:', usersError.message)
  if (auditError) console.error('Audit log fetch error:', auditError.message)

  const allUsers = (users ?? []) as ProfileRow[]
  const logs = (auditLog ?? []) as (AuditLogWithActor & { posts: { title: string } | null })[]

  return (
    <div className="min-h-screen">
      <Nav profile={profile} />

      <main className="max-w-4xl mx-auto px-4 py-10 flex flex-col gap-12">

        {/* ── Section: Users ───────────────────────────────────── */}
        <section>
          <div className="mb-5">
            <h1 className="text-xl font-bold tracking-tight text-slate-100">Users</h1>
            <p className="text-slate-500 text-sm mt-1">
              {allUsers.length} {allUsers.length === 1 ? 'member' : 'members'} · Change roles by selecting from the dropdown.
            </p>
          </div>

          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border">
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider hidden sm:table-cell">
                    Joined
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {allUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-200 font-medium">{user.display_name}</span>
                        {user.id === profile.id && (
                          <span className="text-xs text-slate-600 font-mono">(you)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <RoleSelector
                        userId={user.id}
                        currentRole={user.role}
                        isSelf={user.id === profile.id}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-slate-500 hidden sm:table-cell">
                      {new Date(user.created_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── Section: Audit Log ───────────────────────────────── */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold tracking-tight text-slate-100">Audit Log</h2>
            <p className="text-slate-500 text-sm mt-1">
              Last 100 post mutations. Rows are immutable.
            </p>
          </div>

          {logs.length === 0 ? (
            <div className="card text-center py-12 text-slate-600 text-sm">
              No audit events yet.
            </div>
          ) : (
            <div className="card p-0 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-border">
                    <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">When</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Actor</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider">Action</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider hidden md:table-cell">Post</th>
                    <th className="text-left px-5 py-3 text-xs font-medium text-slate-500 uppercase tracking-wider hidden lg:table-cell">Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface/50 transition-colors align-top">
                      <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap font-mono text-xs">
                        {formatDateTime(log.performed_at)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-300 whitespace-nowrap">
                        {log.profiles.display_name}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`font-mono text-xs font-medium ${ACTION_COLORS[log.action] ?? 'text-slate-400'}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-400 hidden md:table-cell max-w-[180px] truncate">
                        {log.posts?.title ?? (
                          <span className="text-slate-600 italic">deleted</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden lg:table-cell">
                        <DiffCell diff={log.diff} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  )
}

// ---------------------------------------------------------------------------
// DiffCell — renders the before/after diff inline
// ---------------------------------------------------------------------------
function DiffCell({ diff }: { diff: AuditLogWithActor['diff'] }) {
  const changedKeys = Object.keys(diff.after ?? {})

  if (changedKeys.length === 0) {
    return <span className="text-slate-700 text-xs font-mono">—</span>
  }

  return (
    <div className="flex flex-col gap-1 max-w-[260px]">
      {changedKeys.map((key) => {
        const before = (diff.before as Record<string, unknown>)[key]
        const after  = (diff.after  as Record<string, unknown>)[key]
        const isLong = typeof after === 'string' && after.length > 40

        return (
          <div key={key} className="text-xs font-mono">
            <span className="text-slate-600">{key}: </span>
            {isLong ? (
              <span className="text-slate-500 italic">content updated</span>
            ) : (
              <>
                <span className="text-red-400/80 line-through mr-1">
                  {String(before ?? '∅')}
                </span>
                <span className="text-status-published">
                  {String(after)}
                </span>
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
