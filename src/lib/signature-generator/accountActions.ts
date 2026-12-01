'use server' // everything in this file runs on the server, even when called from a button

/*
 * The signed-in person saving their own signature details.
 */
import { revalidatePath } from 'next/cache'
import { getCurrentUser } from './auth'
import { SG_PATH } from './paths'
import { pgCode, query } from './pg'
import type { SignatureData } from './types'

export type SaveResult = { ok: boolean; message: string }

const MAX = 200 // longest value we accept in any one field

/**
 * Saves the signed-in person's details to their own staff row (created on the first save).
 *
 * save_staff_for_user() (supabase/database/schemas/email_signature/functions.sql) does the
 * work. It is given the id and email of the SESSION user, never values from the browser, so
 * nobody can change someone else's details, their email, or whether they're active.
 */
export async function saveMyDetails(data: SignatureData): Promise<SaveResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, message: 'Please sign in again.' }

  const clean = (v: unknown) => String(v ?? '').trim()
  const input = [
    clean(data.brandId),
    clean(data.fName),
    clean(data.lName),
    clean(data.title),
    clean(data.phone),
    clean(data.directLine),
    clean(data.hours),
    clean(data.photo),
  ]
  const [, first, last, , , , , photo] = input

  if (!first || !last) return { ok: false, message: 'Please fill in your first and last name.' }
  if (input.some((v) => v.length > MAX)) return { ok: false, message: `Each field can be at most ${MAX} characters.` }
  if (photo && !photo.startsWith('https://')) return { ok: false, message: 'The photo link must start with https://' }

  try {
    await query('select email_signature.save_staff_for_user($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)', [
      user.id,
      user.email,
      ...input,
    ])
  } catch (e) {
    // 23503 = the brand doesn't exist; 23505 = the email is already linked to another user.
    // 42501 / 22023 are raised by the function itself with a message meant for people.
    const code = pgCode(e)
    const friendly: Record<string, string> = {
      '23503': 'That brand no longer exists. Please pick another one.',
      '23505': 'Your email is already linked to a different intranet account. Please ask an admin to fix it.',
    }
    if (code && friendly[code]) return { ok: false, message: friendly[code] }
    if (code === '42501' || code === '22023') return { ok: false, message: (e as Error).message }
    console.error('save_staff_for_user failed:', e)
    return { ok: false, message: "Couldn't save your details. Please try again." }
  }

  revalidatePath(SG_PATH)
  return { ok: true, message: 'Saved. Your details will be here next time.' }
}
