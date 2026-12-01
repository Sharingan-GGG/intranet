import 'server-only'
import { Pool, type QueryResultRow } from 'pg'

// The Signature Generator's only way into the database: a direct pg pool as `payload_app`,
// which OWNS the email_signature tables and functions, so RLS doesn't apply to it. Same
// approach as the Security Quiz (src/lib/quiz/backend.ts) and the Audit Hub. The standalone
// repo used supabase-js as the signed-in user and let RLS decide; here every caller is
// server code that has already checked who is asking (auth.ts).

declare global {
  // eslint-disable-next-line no-var
  var __signatureGeneratorPool: Pool | undefined
}

/**
 * One small pool for the process. Staging's session pooler is shared (pool_size 15) with
 * Payload, the Audit Hub and the quiz, so this stays at 2. Kept on `global` so dev hot
 * reloads don't leak a pool per edit.
 */
function pool(): Pool {
  if (!global.__signatureGeneratorPool) {
    const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL
    if (!connectionString) throw new Error('POSTGRES_URL is not set: the signature generator cannot reach the database.')
    global.__signatureGeneratorPool = new Pool({
      connectionString,
      ssl: { rejectUnauthorized: false },
      max: 2,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    })
  }
  return global.__signatureGeneratorPool
}

/** Always schema-qualify tables (email_signature.x): a SET search_path on a pooled connection would leak. */
export async function query<T extends QueryResultRow>(text: string, values: unknown[] = []): Promise<T[]> {
  return (await pool().query<T>(text, values)).rows
}

/** The Postgres error code (e.g. '23505'), if the error came from the database. */
export const pgCode = (e: unknown): string | undefined =>
  typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : undefined
