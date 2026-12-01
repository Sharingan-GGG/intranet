"use server";

/*
 * BRANDS. A brand's whole definition is edited as JSON and stored in brands.config.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { logAction } from "@/lib/signature-generator/audit";
import { pgCode, query } from "@/lib/signature-generator/pg";
import { validateBrand } from "@/lib/signature-generator/validateBrand";

export type BrandSaveResult = { ok: boolean; message: string; errors?: string[] };

/**
 * Creates (originalId = null) or updates a brand.
 * The JSON is checked again here: never trust what the browser checked.
 */
export async function saveBrand(originalId: string | null, sortOrder: number, json: string): Promise<BrandSaveResult> {
  const { email } = await requireAdmin();

  let input: unknown;
  try {
    input = JSON.parse(json);
  } catch (e) {
    return { ok: false, message: "That isn't valid JSON.", errors: [(e as Error).message] };
  }
  const result = validateBrand(input);
  if (!result.ok) return { ok: false, message: "Please fix these problems:", errors: result.errors };
  const brand = result.brand;

  // Staff point at the brand id, so it can't change after creation.
  if (originalId && brand.id !== originalId) {
    return { ok: false, message: `The id can't change (it's "${originalId}"). Create a new brand instead.` };
  }

  const order = Number.isFinite(sortOrder) ? Math.round(sortOrder) : 0;

  try {
    if (originalId) {
      await query(
        "update email_signature.brands set name = $2, sort_order = $3, config = $4, updated_at = now() where id = $1",
        [originalId, brand.name, order, JSON.stringify(brand)],
      );
    } else {
      await query(
        "insert into email_signature.brands (id, name, sort_order, config) values ($1, $2, $3, $4)",
        [brand.id, brand.name, order, JSON.stringify(brand)],
      );
    }
  } catch (e) {
    return { ok: false, message: pgCode(e) === "23505" ? `A brand with id "${brand.id}" already exists.` : (e as Error).message };
  }

  await logAction(email, originalId ? "update" : "create", "brand", brand.id);
  revalidatePath("/signature-generator/admin/brands");
  revalidatePath("/signature-generator");
  if (!originalId) redirect(`/signature-generator/admin/brands/${brand.id}`);
  return { ok: true, message: "Saved. The generator shows it straight away." };
}

/** Owners only. The database refuses if staff still use the brand. */
export async function deleteBrand(id: string): Promise<BrandSaveResult> {
  const { email } = await requireAdmin("owner");
  try {
    await query("delete from email_signature.brands where id = $1", [id]);
  } catch (e) {
    return {
      ok: false,
      // 23503 = a foreign key (staff.brand_id) still points here
      message: pgCode(e) === "23503"
        ? "This brand is still used by staff. Move them to another brand first."
        : (e as Error).message,
    };
  }
  await logAction(email, "delete", "brand", id);
  revalidatePath("/signature-generator/admin/brands");
  revalidatePath("/signature-generator");
  redirect("/signature-generator/admin/brands");
}
