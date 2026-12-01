import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { getCachedAuth } from '@/utilities/getCachedAuth'
import type { Role } from './db'
import { SG_ADMIN_PATH, SG_PATH } from './paths'
import { query } from './pg'
import { adminRole, isSuperAdmin } from './roles'

// "WHO IS SIGNED IN?" The intranet's Payload session (Google Workspace SSO) is the only
// identity. The standalone repo verified a Supabase session itself; that, the login pages and
// the session proxy are gone. Identity never comes from the browser: only from the session.

export type SignedInUser = { id: string; email: string; name: string }
export type Admin = { email: string; role: Role }

/** The signed-in intranet user, or null. Cached per request. */
export const getCurrentUser = cache(async (): Promise<(SignedInUser & { roles: string[] }) | null> => {
  const { user } = await getCachedAuth()
  if (!user || user.collection !== 'users' || !user.email) return null
  return {
    id: String(user.id),
    email: user.email.toLowerCase(),
    name: user.name?.trim() ?? '',
    roles: (user.roles ?? []).filter((r): r is NonNullable<typeof r> => Boolean(r)).map(String),
  }
})

/**
 * Is the visitor a portal admin? Never redirects, so it can also drive the "Admin" button.
 * Cached per request: the admin layout and the page both ask, the table is read once.
 * Each request checks again, so removing an admin takes effect on their next page load.
 */
export const getAdmin = cache(async (): Promise<
  { ok: true; admin: Admin } | { ok: false; reason: 'signed-out' | 'not-admin' }
> => {
  const user = await getCurrentUser()
  if (!user) return { ok: false, reason: 'signed-out' }

  let tableRole: string | null = null
  if (!isSuperAdmin(user.roles)) {
    const rows = await query<{ role: string }>('select role from email_signature.admins where email = $1', [user.email])
    tableRole = rows[0]?.role ?? null
  }
  const role = adminRole(user.roles, tableRole)
  return role ? { ok: true, admin: { email: user.email, role } } : { ok: false, reason: 'not-admin' }
})

/**
 * Call this FIRST in every admin page and server action. Server actions can be called
 * directly, without loading any page, so each one must check for itself.
 * minRole "owner" blocks editors from owner-only actions (deleting staff and brands).
 */
export async function requireAdmin(minRole: Role = 'editor'): Promise<Admin> {
  const result = await getAdmin()
  if (!result.ok) redirect(result.reason === 'signed-out' ? '/login' : SG_PATH)
  if (minRole === 'owner' && result.admin.role !== 'owner') redirect(`${SG_ADMIN_PATH}?error=owner-only`)
  return result.admin
}
