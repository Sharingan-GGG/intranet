import { notFound } from "next/navigation";
import SignatureApp from "@/components/signature-generator/SignatureApp";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { toBrand, type BrandRow, type StaffRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";

export const dynamic = "force-dynamic";

/**
 * An admin's view of one person's signature, opened from the Users page.
 * The slug is their email before the @ (profilePath() in paths.ts). Shows their last
 * synced Workspace details; non-admins are sent back to their own signature.
 */
export default async function PersonSignature({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const { slug } = await params;

  const [[person], brandRows] = await Promise.all([
    // Unique today; if two domains ever share a name, the active one wins
    query<StaffRow>(
      "select * from email_signature.staff where split_part(email, '@', 1) = lower($1) order by active desc, email limit 1",
      [decodeURIComponent(slug)],
    ),
    query<BrandRow>("select * from email_signature.brands order by sort_order, name"),
  ]);
  if (!person) notFound();

  const name = `${person.first_name} ${person.last_name}`.trim() || person.email;
  return (
    <SignatureApp brands={brandRows.map(toBrand)} person={person} loginEmail={person.email} isAdmin
      viewing={{ name }}
      notice={person.active ? null : "This person is inactive (suspended or no longer in Workspace), so they can't open their signature."} />
  );
}
