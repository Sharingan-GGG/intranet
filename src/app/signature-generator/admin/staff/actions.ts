"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { logAction } from "@/lib/signature-generator/audit";
import { pgCode, query } from "@/lib/signature-generator/pg";

/** What every action sends back to the form: success flag + a message to show. */
export type FormState = { ok: boolean; message: string } | null;

/** The staff columns an admin can set (everything except id, user_id, active, timestamps). */
const FIELDS = [
  "brand_id", "first_name", "last_name", "email", "job_title",
  "department", "phone", "direct_line", "hours", "photo_url",
] as const;
type StaffInput = Record<(typeof FIELDS)[number], string>;

/** Reads the staff fields from any source (form or CSV row). trim() removes stray spaces. */
function readStaff(get: (key: string) => string): StaffInput {
  const row = Object.fromEntries(FIELDS.map((f) => [f, get(f).trim()])) as StaffInput;
  row.email = row.email.toLowerCase(); // emails are compared in lowercase everywhere
  row.brand_id = row.brand_id.toLowerCase();
  return row;
}

/** Returns a problem message, or null when the row is OK. */
function problem(s: StaffInput): string | null {
  if (!s.brand_id || !s.first_name || !s.last_name || !s.email) return "Brand, first name, last name and email are required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) return `"${s.email}" doesn't look like an email address.`;
  if (s.photo_url && !s.photo_url.startsWith("https://")) return "The photo link must start with https://";
  return null;
}

/**
 * Adds a new person, or updates an existing one when the form includes an id.
 * The (_prev, formData) signature is what React's useActionState expects.
 */
export async function saveStaff(_prev: FormState, formData: FormData): Promise<FormState> {
  const { email: actor } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const staff = readStaff((k) => String(formData.get(k) ?? ""));

  const bad = problem(staff);
  if (bad) return { ok: false, message: bad };

  // Column names come from the fixed FIELDS list, never from the form; values are parameters.
  const values = FIELDS.map((f) => staff[f]);
  try {
    if (id) {
      const set = FIELDS.map((f, i) => `${f} = $${i + 1}`).join(", ");
      await query(`update email_signature.staff set ${set}, updated_at = now() where id = $${FIELDS.length + 1}`, [...values, id]);
    } else {
      await query(
        `insert into email_signature.staff (${FIELDS.join(", ")}) values (${FIELDS.map((_, i) => `$${i + 1}`).join(", ")})`,
        values,
      );
    }
  } catch (e) {
    // 23505 = "unique value already exists" (email); 23503 = "brand doesn't exist" (foreign key)
    const friendly: Record<string, string> = {
      "23505": "Someone with that email already exists.",
      "23503": "That brand doesn't exist.",
    };
    return { ok: false, message: friendly[pgCode(e) ?? ""] ?? (e as Error).message };
  }

  await logAction(actor, id ? "update" : "create", "staff", id || staff.email, { email: staff.email });
  revalidatePath("/signature-generator/admin/staff"); // tells Next.js the list page has new data
  return { ok: true, message: "Saved." };
}

/** Deactivated people can't open or save their signature, but stay in the database. */
export async function setStaffActive(id: string, active: boolean) {
  const { email: actor } = await requireAdmin();
  await query("update email_signature.staff set active = $2, updated_at = now() where id = $1", [id, active]);
  await logAction(actor, active ? "reactivate" : "deactivate", "staff", id);
  revalidatePath("/signature-generator/admin/staff");
}

/**
 * Clears the link between a staff row and a sign-in account (staff.user_id). The next time
 * someone signs in with the row's email, it's linked to their account again.
 */
export async function unlinkStaffLogin(id: string) {
  const { email: actor } = await requireAdmin();
  await query("update email_signature.staff set user_id = null, updated_at = now() where id = $1", [id]);
  await logAction(actor, "unlink", "staff", id);
  revalidatePath("/signature-generator/admin/staff");
}

/** Permanent delete: owners only. */
export async function deleteStaff(id: string) {
  const { email: actor } = await requireAdmin("owner");
  await query("delete from email_signature.staff where id = $1", [id]);
  await logAction(actor, "delete", "staff", id);
  revalidatePath("/signature-generator/admin/staff");
}

/**
 * Bulk add/update from CSV rows. "Upsert" = insert, or update if the email already exists.
 * Rows with problems are skipped and reported back (first few only).
 */
export async function importStaff(rows: Record<string, string>[]): Promise<FormState> {
  const { email: actor } = await requireAdmin();

  const clean: StaffInput[] = [];
  const skipped: string[] = [];
  rows.forEach((r, i) => {
    const row = readStaff((k) => r[k] ?? "");
    const bad = problem(row);
    if (bad) skipped.push(`row ${i + 2}: ${bad}`); // +2 = header line + 1-based counting
    else clean.push(row);
  });

  if (clean.length === 0) {
    return { ok: false, message: `No valid rows. ${skipped.slice(0, 3).join("; ")}` };
  }

  // One statement, so the import is all-or-nothing. A CSV listing the same email twice keeps
  // its last row (ON CONFLICT can't update one row twice in a statement).
  const unique = [...new Map(clean.map((r) => [r.email, r])).values()];
  const cols = FIELDS.join(", ");
  try {
    await query(
      `insert into email_signature.staff (${cols})
       select ${cols} from jsonb_to_recordset($1::jsonb) as r(${FIELDS.map((f) => `${f} text`).join(", ")})
       on conflict (email) do update set ${FIELDS.filter((f) => f !== "email").map((f) => `${f} = excluded.${f}`).join(", ")}, updated_at = now()`,
      [JSON.stringify(unique)],
    );
  } catch (e) {
    return { ok: false, message: pgCode(e) === "23503" ? "A row uses a brand_id that doesn't exist." : (e as Error).message };
  }

  await logAction(actor, "import", "staff", undefined, { count: unique.length, skipped: skipped.length });
  revalidatePath("/signature-generator/admin/staff");
  const extra = skipped.length ? ` Skipped ${skipped.length}: ${skipped.slice(0, 3).join("; ")}${skipped.length > 3 ? "…" : ""}` : "";
  return { ok: true, message: `Imported ${unique.length} people.${extra}` };
}
