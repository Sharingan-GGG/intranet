import 'server-only'
import { toBrand, type BrandRow, type StaffRow } from './db'
import { query } from './pg'
import { syncOneFromWorkspace } from './workspace'

/**
 * Everything the generator needs for the signed-in person:
 *   - every brand (in drop-down order), and
 *   - their staff row, refreshed live from Google Workspace on every visit.
 *
 * If Workspace can't be reached, the stored row is used and `stale` is true.
 * The email comes from the session, never from the browser.
 */
export async function loadGeneratorData(user: { email: string }) {
  const [brandRows, live] = await Promise.all([
    query<BrandRow>('select * from email_signature.brands order by sort_order, name'),
    syncOneFromWorkspace(user.email).then(
      (row) => ({ row, stale: false }),
      (e) => {
        console.error('Signature generator: Workspace lookup failed, using the stored row:', e)
        return { row: null, stale: true }
      },
    ),
  ])

  let me: StaffRow | null = live.row
  if (!me) {
    const rows = await query<StaffRow>('select * from email_signature.staff where email = $1', [user.email])
    me = rows[0] ?? null
  }
  return { brands: brandRows.map(toBrand), me, stale: live.stale }
}
