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
  /** Legacy: the brand they last saved with. Brands are now picked in the browser. */
  brand_id: string | null;
  first_name: string;
  last_name: string;
  /** Their sign-in email, in lowercase. The signature shows the brand alias instead. */
  email: string;
  job_title: string;
  department: string;
  /** Workspace work phone (mobile if there's none). */
  phone: string;
  /** Workspace custom attribute Employee_Information.Second_Phone. */
  direct_line: string;
  /** Employee_Information.Working_Hours, without the "Hours:" prefix. Blank = the brand's hours. */
  hours: string;
  /** Employee_Information.Photo (https only). */
  photo_url: string;
  /** Google Workspace OU, e.g. "/Consultants". */
  org_unit_path: string;
  /** false = suspended in or removed from Workspace. */
  active: boolean;
  /** Last copied from Workspace. Null = never synced. */
  synced_at: string | null;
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

/**
 * A staff row (Workspace details) drawn for one brand. The phones depend on the brand:
 *   - "labelled" brands: D: = their phone, P: = the brand's main number
 *   - "combined" brands: their phone | their second phone
 */
export type Person = Pick<StaffRow, "email" | "first_name" | "last_name" | "job_title" | "phone" | "direct_line" | "hours" | "photo_url">;

export function staffToData(s: Person, brand: Brand): SignatureData {
  const labelled = brand.layout.phoneMode === "labelled";
  return {
    brandId: brand.id,
    fName: s.first_name,
    lName: s.last_name,
    title: s.job_title,
    email: signatureEmail(s.email, brand),
    phone: labelled ? brand.mainPhone ?? "" : s.phone,
    directLine: labelled ? s.phone : s.direct_line,
    hours: s.hours,
    photo: s.photo_url || null,
  };
}
