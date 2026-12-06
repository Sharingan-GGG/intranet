"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { logAction } from "@/lib/signature-generator/audit";
import { syncAllFromWorkspace } from "@/lib/signature-generator/workspace";

export type SyncResult = { ok: boolean; message: string };

/** Copies every Google Workspace user into the Users table. Owners and editors. */
export async function syncUsers(): Promise<SyncResult> {
  const { email: actor } = await requireAdmin();
  try {
    const { synced, deactivated } = await syncAllFromWorkspace();
    await logAction(actor, "sync", "staff", undefined, { synced, deactivated });
    revalidatePath("/signature-generator/admin", "layout");
    return { ok: true, message: `Synced ${synced} users${deactivated ? `, ${deactivated} deactivated` : ""}.` };
  } catch (e) {
    console.error("Signature generator: Workspace sync failed:", e);
    return { ok: false, message: `Sync failed: ${(e as Error).message}` };
  }
}
