import { requireAdmin } from "@/lib/signature-generator/auth";
import { DEFAULT_BRANDS } from "@/lib/signature-generator/brands";
import { query } from "@/lib/signature-generator/pg";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import BrandEditor from "../BrandEditor";

/** New brands start as a copy of the CTG seed brand, renamed, so every field is there to edit. */
export default async function NewBrandPage() {
  await requireAdmin();
  const [{ count }] = await query<{ count: number }>("select count(*)::int as count from email_signature.brands");
  const starter = { ...DEFAULT_BRANDS[0], id: "new-brand-id", name: "New brand" };

  return (
    <>
      <PageHeader back={{ href: "/signature-generator/admin/brands", label: "Brands" }} title="Add a brand" description="Change the id (it can't be changed later), name, links and layout, then create it." />
      <BrandEditor brand={starter} sortOrder={count ?? 0} isNew canDelete={false} />
    </>
  );
}
