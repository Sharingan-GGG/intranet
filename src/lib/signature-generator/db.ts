/*
 * TypeScript shapes for rows in each database table (supabase/database/schemas/email_signature/tables.sql).
 * Names are snake_case, exactly as they appear in the database.
 * Update this file whenever you change a table.
 */
import { signatureEmail } from "./email";
import type { Brand, SignatureData } from "./types";

export type Role = "owner" | "editor";

export type AdminRow = { email: string; role: Role };

export type BrandRow = {
  id: string;
  name: string;
  sort_order: number;
  config: Brand; // the full brand definition (layout, icons, socials, email domain, webinar banner…)
  updated_at: string;
};

export type StaffRow = {
  id: string;
  /** The Intranet user (public.users.id = sign-in id as text). Null until they first open the generator. */
  user_id: string | null;
  brand_id: string;
  first_name: string;
  last_name: string;
  /** Their sign-in email, in lowercase. The signature shows the brand alias instead. */
  email: string;
  job_title: string;
  department: string;
  phone: string;
  direct_line: string;
  hours: string;
  photo_url: string;
  active: boolean;
};

export type AuditRow = {
  id: number;
  actor_email: string;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

/**
 * Database row → the Brand the app uses. The id and name columns win over the
 * copies inside config, so renaming in the Brands page always takes effect.
 */
export function toBrand(row: BrandRow): Brand {
  return { ...row.config, id: row.id, name: row.name };
}

/** Turns a staff row (database names) into the generator's form data (app names). */
export function staffToData(s: StaffRow, brand: Brand | undefined): SignatureData {
  return {
    brandId: s.brand_id,
    fName: s.first_name,
    lName: s.last_name,
    title: s.job_title,
    email: signatureEmail(s.email, brand),
    phone: s.phone,
    directLine: s.direct_line,
    hours: s.hours,
    photo: s.photo_url || null,
  };
}
