import { notFound } from "next/navigation";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { requireAdmin } from "@/lib/signature-generator/auth";
import type { StaffRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";
import StaffForm from "../StaffForm";

// The [id] folder name means this part of the URL arrives as params.id.
// params is a Promise in current Next.js, so we await it.
export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  // Not a uuid → no such person (Postgres would reject the comparison)
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const [[person], brands] = await Promise.all([
    isUuid ? query<StaffRow>("select * from email_signature.staff where id = $1", [id]) : Promise.resolve([]),
    query<{ id: string; name: string }>("select id, name from email_signature.brands order by sort_order"),
  ]);
  if (!person) notFound(); // shows the 404 page

  return (
    <>
      <PageHeader back={{ href: "/signature-generator/admin/staff", label: "Staff" }} title={`Edit ${person.first_name} ${person.last_name}`} />
      <StaffForm brands={brands} person={person} />
    </>
  );
}
