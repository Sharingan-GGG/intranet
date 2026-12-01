import 'server-only'
import { toBrand, type BrandRow, type StaffRow } from './db'
import { query } from './pg'

/**
 * Everything the generator needs for the signed-in person:
 *   - every brand (in drop-down order), and
 *   - their own saved staff row, or null if they haven't saved one yet.
 *
 * staff_for_user() finds the row linked to their intranet user (staff.user_id). The first
 * time, it links the row an admin created for their email, so imported details show up
 * straight away. The id and email come from the session, never from the browser.
 */
export async function loadGeneratorData(user: { id: string; email: string }) {
  const [brandRows, mine] = await Promise.all([
    query<BrandRow>('select * from email_signature.brands order by sort_order, name'),
    query<StaffRow>('select * from email_signature.staff_for_user($1, $2)', [user.id, user.email]),
  ])
  return { brands: brandRows.map(toBrand), me: mine[0] ?? null }
}
