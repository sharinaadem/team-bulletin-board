# Team Bulletin Board Learning Path

Read in this order from basics to advanced:

1. `/home/runner/work/team-bulletin-board/team-bulletin-board/package.json`  
   Why: stack + run commands (`dev`, `build`, `lint`, `type-check`) and no `test` script.  
   Cite: `package.json:5-18`

2. `/home/runner/work/team-bulletin-board/team-bulletin-board/.env.local.example`  
   Why: key boundary model (public anon key vs server-only service role key).  
   Cite: `.env.local.example:1-10`

3. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/types/database.ts`  
   Why: canonical data model (roles, statuses, audit actions, typed tables/functions).  
   Cite: `src/types/database.ts:5-8,94-120,125-134`

4. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/lib/supabase/client.ts`  
   Why: browser client setup and RLS expectation.  
   Cite: `src/lib/supabase/client.ts:1-14`

5. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/lib/supabase/server.ts`  
   Why: user-scoped server client vs privileged service client (RLS bypass).  
   Cite: `src/lib/supabase/server.ts:10-12,39-42,43-67`

6. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/lib/supabase/middleware.ts`  
   Why: middleware cookie sync and token refresh mechanics.  
   Cite: `src/lib/supabase/middleware.ts:2-5,18-33`

7. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/middleware.ts`  
   Why: global auth gate, route allowlist, and redirect behavior.  
   Cite: `src/middleware.ts:11-13,35-40,46-57,62-65`

8. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/layout.tsx`  
   Why: root shell/metadata baseline for all routes.  
   Cite: `src/app/layout.tsx:4-10,12-19`

9. OAuth flow end-to-end:
   - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/(auth)/login/page.tsx`
   - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/(auth)/login/LoginButton.tsx`
   - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/auth/callback/route.ts`
   - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/auth/signout/route.ts`  
   Why: GitHub OAuth start, callback exchange, safe redirect, signout.  
   Cite: `login/page.tsx:2-4,15-23,71-73; LoginButton.tsx:20-26; auth/callback/route.ts:16-20,28-37; auth/signout/route.ts:2-4,8-17`

10. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/lib/auth/guards.ts`  
    Why: RBAC contract (`require*` guards, role hierarchy, ownership editing rules).  
    Cite: `src/lib/auth/guards.ts:24-29,35-64,70-85,92-99,105-124`

11. `/home/runner/work/team-bulletin-board/team-bulletin-board/src/components/Nav.tsx`  
    Why: role-driven navigation and signout wiring.  
    Cite: `src/components/Nav.tsx:31-41,51-55`

12. Feed flow:
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/page.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/components/PostCard.tsx`  
    Why: query scoping by role + feed presentation.  
    Cite: `src/app/page.tsx:3-7,30-46,48-56; src/components/PostCard.tsx:21-29,39-43`

13. Post creation flow:
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/posts/new/page.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/posts/new/NewPostForm.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/api/posts/route.ts`  
    Why: writer/admin guard, client submit, server validation/insert, audit write.  
    Cite: `new/page.tsx:2-3,15-22; NewPostForm.tsx:31-35,45-47; api/posts/route.ts:2-4,11-21,52-67,76-99`

14. Post read/edit/delete flow:
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/posts/[id]/page.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/posts/[id]/PostEditor.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/api/posts/[id]/route.ts`  
    Why: visibility, ownership checks, status transitions, diffing, mutation audit log.  
    Cite: `posts/[id]/page.tsx:3-6,52-61,124-127; PostEditor.tsx:15-19,38-42,56-63,74-90,164-176; api/posts/[id]/route.ts:77-83,95-105,124-129,131-152,166-217`

15. Admin flow:
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/admin/page.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/admin/RoleSelector.tsx`
    - `/home/runner/work/team-bulletin-board/team-bulletin-board/src/app/api/admin/users/[id]/route.ts`  
    Why: role management UI/API and audit timeline visibility.  
    Cite: `admin/page.tsx:1-3,36-41,46-57,124-131; RoleSelector.tsx:4,31-35,49-56; api/admin/users/[id]/route.ts:2-4,19-29,31-37,56-64`

## Architecture evidence notes

- No docs/tests/migrations files were present in this snapshot (`**/*.md`, `**/*test*`, `**/*.sql` initially matched none), so code comments + types are the main architecture guide.
- `package.json` has no test script (`package.json:5-11`).
