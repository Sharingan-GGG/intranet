import 'server-only'
import { query } from './pg'

/**
 * Adds one line to the activity log (email_signature.audit_log, shown at /signature-generator/admin/log).
 * If logging fails, the main action still succeeds; the error goes to the server console.
 */
export async function logAction(
  actor: string, // who did it (email)
  action: string, // e.g. "create", "delete"
  entity: string, // e.g. "staff", "brand"
  entityId?: string, // which row
  details?: Record<string, unknown>, // anything extra worth keeping
) {
  try {
    await query(
      'insert into email_signature.audit_log (actor_email, action, entity, entity_id, details) values ($1, $2, $3, $4, $5)',
      [actor, action, entity, entityId ?? null, details ? JSON.stringify(details) : null],
    )
  } catch (e) {
    console.error('Activity log failed:', (e as Error).message)
  }
}
