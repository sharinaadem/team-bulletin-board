// src/types/database.ts
// Hand-authored to match the v3 migration exactly.
// If you later run `supabase gen types typescript`, replace this file with the output.

export type UserRole = 'admin' | 'writer' | 'reader'
export type PostStatus = 'draft' | 'published' | 'archived'
export type AuditAction = 'created' | 'updated' | 'published' | 'unpublished' | 'deleted'

// ---------------------------------------------------------------------------
// Row shapes — what you read back from SELECT queries
// ---------------------------------------------------------------------------

export interface ProfileRow {
  id: string              // UUID — mirrors auth.users.id
  display_name: string
  role: UserRole
  created_at: string      // ISO 8601 timestamptz
  updated_at: string
}

export interface PostRow {
  id: string
  author_id: string
  title: string
  body: string
  status: PostStatus
  created_at: string
  updated_at: string
  published_at: string | null  // NULL when status !== 'published'
}

// diff shape contract from the migration comment:
// { before: { ...changedFields }, after: { ...changedFields } }
// {} for 'created' action (no prior state)
export interface AuditDiff {
  before: Partial<PostRow>
  after: Partial<PostRow>
}

export interface PostAuditLogRow {
  id: string
  post_id: string
  actor_id: string
  action: AuditAction
  diff: AuditDiff
  performed_at: string
}

// ---------------------------------------------------------------------------
// Insert shapes — what you pass to INSERT statements
// (omit server-defaulted fields: id, created_at, updated_at, published_at)
// ---------------------------------------------------------------------------

export interface ProfileInsert {
  id: string            // must equal auth.users.id
  display_name: string
  role?: UserRole       // defaults to 'reader' in the DB
}

export interface PostInsert {
  author_id: string
  title: string
  body: string
  status?: PostStatus   // defaults to 'draft' in the DB
}

export interface PostAuditLogInsert {
  post_id: string
  actor_id: string
  action: AuditAction
  diff: AuditDiff
}

// ---------------------------------------------------------------------------
// Update shapes — all fields optional except the identifying PK
// ---------------------------------------------------------------------------

export interface ProfileUpdate {
  display_name?: string
  role?: UserRole
}

export interface PostUpdate {
  title?: string
  body?: string
  status?: PostStatus
}

// ---------------------------------------------------------------------------
// Supabase DB type map — used when constructing the typed client
// createClient<Database>(url, key)
// ---------------------------------------------------------------------------

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow
        Insert: ProfileInsert
        Update: ProfileUpdate
      }
      posts: {
        Row: PostRow
        Insert: PostInsert
        Update: PostUpdate
      }
      post_audit_log: {
        Row: PostAuditLogRow
        Insert: PostAuditLogInsert
        Update: never   // immutable — trigger blocks all UPDATEs
      }
    }
    Functions: {
      current_user_role: {
        Args: Record<string, never>
        Returns: UserRole
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Convenience: PostRow joined with its author profile (used on feed page)
// ---------------------------------------------------------------------------
export interface PostWithAuthor extends PostRow {
  profiles: Pick<ProfileRow, 'display_name' | 'role'>
}

// ---------------------------------------------------------------------------
// Convenience: AuditLogRow joined with the actor profile
// ---------------------------------------------------------------------------
export interface AuditLogWithActor extends PostAuditLogRow {
  profiles: Pick<ProfileRow, 'display_name'>
}
