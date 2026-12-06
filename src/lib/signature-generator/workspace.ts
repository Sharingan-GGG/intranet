import 'server-only'
import { getAdminAccessToken } from '@/lib/google-admin'
import type { StaffRow } from './db'
import { query } from './pg'

/*
 * Google Workspace is the source of truth for people. Changes are made in Google Admin;
 * this file copies them into email_signature.staff:
 *   - syncAllFromWorkspace(): every user (the "Sync from Workspace" button)
 *   - syncOneFromWorkspace(): the signed-in person, each time they open the generator
 * Reads use the existing admin.directory.user.readonly delegation (src/lib/google-admin.ts);
 * projection=full adds the Employee_Information custom attributes.
 */

const API = 'https://admin.googleapis.com/admin/directory/v1/users'
const FIELDS =
  'primaryEmail,name(givenName,familyName),organizations(title,primary),phones(value,type,primary),orgUnitPath,suspended,thumbnailPhotoUrl,customSchemas'

type GoogleUser = {
  primaryEmail: string
  name?: { givenName?: string; familyName?: string }
  organizations?: { title?: string; primary?: boolean }[]
  phones?: { value?: string; type?: string; primary?: boolean }[]
  orgUnitPath?: string
  suspended?: boolean
  /** Google account profile photo, e.g. https://lh3.googleusercontent.com/a-/…=s96-c */
  thumbnailPhotoUrl?: string
  customSchemas?: { Employee_Information?: { Photo?: string; Second_Phone?: string; Working_Hours?: string } }
}

/** The staff columns that come from Workspace. */
export type WorkspacePerson = Pick<
  StaffRow,
  'email' | 'first_name' | 'last_name' | 'job_title' | 'phone' | 'direct_line' | 'hours' | 'photo_url' | 'org_unit_path' | 'active'
>

const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/**
 * The Google profile photo at 400px: swaps the size suffix (=s96-c) for =s400.
 * Note: lh3.google.com/ao/… links show the real photo only to someone signed in to Google;
 * others get the grey default silhouette.
 */
export function googlePhoto400(url: unknown): string {
  const u = s(url)
  if (!u.startsWith('https://')) return ''
  return /=[^/=]*$/.test(u) ? u.replace(/=[^/=]*$/, '=s400') : `${u}=s400`
}

/** Workspace user → staff columns. phone = work (else mobile); direct_line = Second_Phone. */
export function toPerson(u: GoogleUser): WorkspacePerson {
  const phones = u.phones ?? []
  const phone = phones.find((p) => p.type === 'work')?.value ?? phones.find((p) => p.type === 'mobile')?.value
  const org = u.organizations?.find((o) => o.primary) ?? u.organizations?.[0]
  const extra = u.customSchemas?.Employee_Information ?? {}
  // The Google profile photo (same one the intranet shows); Employee_Information.Photo only if there is none
  const custom = s(extra.Photo)
  const photo = googlePhoto400(u.thumbnailPhotoUrl) || (custom.startsWith('https://') ? custom : '')
  return {
    email: u.primaryEmail.toLowerCase(),
    first_name: s(u.name?.givenName),
    last_name: s(u.name?.familyName),
    job_title: s(org?.title),
    phone: s(phone),
    direct_line: s(extra.Second_Phone),
    hours: s(extra.Working_Hours).replace(/^hours\s*:\s*/i, ''), // stored as "Hours: Mon-Fri …"
    photo_url: photo,
    org_unit_path: s(u.orgUnitPath) || '/',
    active: !u.suspended,
  }
}

async function directory(url: URL): Promise<unknown> {
  url.searchParams.set('projection', 'full')
  url.searchParams.set('fields', url.pathname.endsWith('/users') ? `nextPageToken,users(${FIELDS})` : FIELDS)
  const res = await fetch(url, { headers: { Authorization: `Bearer ${await getAdminAccessToken()}` }, cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Directory API ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`)
  return res.json()
}

const COLS = ['email', 'first_name', 'last_name', 'job_title', 'phone', 'direct_line', 'hours', 'photo_url', 'org_unit_path'] as const

/** Insert or update rows by email. brand_id and user_id are left alone. */
async function upsert(people: WorkspacePerson[]): Promise<StaffRow[]> {
  const cols = [...COLS, 'active'].join(', ')
  return query<StaffRow>(
    `insert into email_signature.staff (${cols}, synced_at)
     select ${cols}, now() from jsonb_to_recordset($1::jsonb)
       as r(${COLS.map((c) => `${c} text`).join(', ')}, active boolean)
     on conflict (email) do update set
       ${[...COLS.filter((c) => c !== 'email'), 'active'].map((c) => `${c} = excluded.${c}`).join(', ')},
       synced_at = now(), updated_at = now()
     returning *`,
    [JSON.stringify(people)],
  )
}

/** Copies every Workspace user in. Anyone no longer in Workspace is deactivated, never deleted. */
export async function syncAllFromWorkspace(): Promise<{ synced: number; deactivated: number }> {
  const people: WorkspacePerson[] = []
  let pageToken = ''
  do {
    const url = new URL(API)
    url.searchParams.set('customer', 'my_customer')
    url.searchParams.set('maxResults', '500')
    if (pageToken) url.searchParams.set('pageToken', pageToken)
    const page = (await directory(url)) as { users?: GoogleUser[]; nextPageToken?: string }
    people.push(...(page.users ?? []).map(toPerson))
    pageToken = page.nextPageToken ?? ''
  } while (pageToken)

  // An empty list would deactivate everyone: treat it as a failed read instead
  if (people.length === 0) throw new Error('Workspace returned no users; nothing was changed.')

  await upsert(people)
  const gone = await query(
    'update email_signature.staff set active = false, synced_at = now(), updated_at = now() where active and email <> all($1::text[]) returning id',
    [people.map((p) => p.email)],
  )
  return { synced: people.length, deactivated: gone.length }
}

/**
 * Refreshes one person's row from Workspace and returns it.
 * Throws if Workspace can't be reached; returns null if they aren't in Workspace.
 */
export async function syncOneFromWorkspace(email: string): Promise<StaffRow | null> {
  const user = (await directory(new URL(`${API}/${encodeURIComponent(email)}`))) as GoogleUser | null
  if (!user) return null
  const [row] = await upsert([toPerson(user)])
  return row ?? null
}
