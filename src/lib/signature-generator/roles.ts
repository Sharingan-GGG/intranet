// Who is a portal admin? Pure function, no I/O. Unit-tested in roles.test.ts.
//
// THE RULE (same as my_admin_role() in the standalone repo):
//   - Intranet super admins (Payload role 'super-admin')  → 'owner', automatically.
//   - Otherwise their row in email_signature.admins        → 'editor' or 'owner'.
//   - Otherwise                                             → null (not an admin).
// Payload's 'admin' role grants nothing here on purpose. Fails closed: an unrecognised
// value in the admins table never grants access.

import type { Role } from './db'

export function adminRole(
  payloadRoles: readonly (string | null | undefined)[],
  tableRole: string | null | undefined,
): Role | null {
  if (payloadRoles.some((r) => typeof r === 'string' && r.trim().toLowerCase() === 'super-admin')) return 'owner'
  return tableRole === 'owner' || tableRole === 'editor' ? tableRole : null
}

export const isSuperAdmin = (payloadRoles: readonly (string | null | undefined)[]) =>
  adminRole(payloadRoles, null) === 'owner'
