'use client'
// src/app/admin/RoleSelector.tsx
// Inline role dropdown for the users table.
// Calls PATCH /api/admin/users/[id] to update the role.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { UserRole } from '@/types/database'

interface RoleSelectorProps {
  userId: string
  currentRole: UserRole
  isSelf: boolean
}

const ROLES: UserRole[] = ['reader', 'writer', 'admin']

export default function RoleSelector({ userId, currentRole, isSelf }: RoleSelectorProps) {
  const router = useRouter()
  const [role, setRole] = useState<UserRole>(currentRole)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value as UserRole
    if (next === role) return

    setSaving(true)
    setError(null)

    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: next }),
    })

    if (!res.ok) {
      const data = await res.json()
      setError(data.error ?? 'Failed to update role.')
      setSaving(false)
      return
    }

    setRole(next)
    setSaving(false)
    router.refresh()
  }

  // Prevent admins from accidentally demoting themselves
  if (isSelf) {
    return (
      <div className="flex items-center gap-2">
        <span className={`role-${role}`}>{role}</span>
        <span className="text-xs text-slate-600">(can't edit own role)</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={role}
        onChange={handleChange}
        disabled={saving}
        className="select text-xs py-1 px-2 w-28"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      {saving && (
        <svg className="animate-spin h-3.5 w-3.5 text-accent" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {error && <span className="text-red-400 text-xs">{error}</span>}
    </div>
  )
}
