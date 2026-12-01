import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { toBrand, type BrandRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import BrandEditor from "../BrandEditor";

export default async function EditBrandPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { role } = await requireAdmin();
  const [row] = await query<BrandRow>("select * from email_signature.brands where id = $1", [id]);
  if (!row) notFound();

  return (
    <>
      <PageHeader back={{ href: "/signature-generator/admin/brands", label: "Brands" }} title={row.name} />
      <BrandEditor brand={toBrand(row)} sortOrder={row.sort_order} isNew={false} canDelete={role === "owner"} />
    </>
  );
}
