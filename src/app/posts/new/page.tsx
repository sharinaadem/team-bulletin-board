// src/app/posts/new/page.tsx
// Create a new post — writer + admin only.
// Server component: guards the route and fetches profile for Nav.

import { redirect } from 'next/navigation'
import { requireWriter, AuthError } from '@/lib/auth/guards'
import Nav from '@/components/Nav'
import NewPostForm from './NewPostForm'

export const metadata = { title: 'New post' }

export default async function NewPostPage() {
  let profile
  try {
    const result = await requireWriter()
    profile = result.profile
  } catch (err) {
    if (err instanceof AuthError && err.status === 403) {
      redirect('/?error=forbidden')
    }
    redirect('/login')
  }

  return (
    <div className="min-h-screen">
      <Nav profile={profile} />

      <main className="max-w-2xl mx-auto px-4 py-10">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            New post
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Drafts are only visible to you and admins until published.
          </p>
        </div>

        <div className="card">
          <NewPostForm />
        </div>
      </main>
    </div>
  )
}
