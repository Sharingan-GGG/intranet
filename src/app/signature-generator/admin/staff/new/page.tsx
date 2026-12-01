import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { query } from "@/lib/signature-generator/pg";
import StaffForm from "../StaffForm";

export default async function NewStaffPage() {
  await requireAdmin();
  const brands = await query<{ id: string; name: string }>("select id, name from email_signature.brands order by sort_order");
  return (
    <>
      <PageHeader back={{ href: "/signature-generator/admin/staff", label: "Staff" }} title="Add a person" />
      <StaffForm brands={brands} />
    </>
  );
}
