import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { requireAdmin } from "@/lib/signature-generator/auth";
import type { StaffRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";
import SyncButton from "./SyncButton";
import UsersTable, { type UserListRow } from "./UsersTable";

const when = (d: Date) =>
  d.toLocaleString("en-AU", { timeZone: "Australia/Adelaide", dateStyle: "medium", timeStyle: "short" });

/** Read-only copy of Google Workspace. People are added, changed and removed in Google Admin. */
export default async function UsersPage() {
  await requireAdmin();
  // Active people first, then alphabetical by surname
  const [users, [{ last_sync: lastSync }]] = await Promise.all([
    query<StaffRow>("select * from email_signature.staff order by active desc, last_name, first_name"),
    query<{ last_sync: Date | null }>("select max(synced_at) as last_sync from email_signature.staff"),
  ]);

  // Only what the table shows goes to the browser
  const rows: UserListRow[] = users.map((u) => ({
    id: u.id,
    name: `${u.first_name} ${u.last_name}`.trim(),
    jobTitle: u.job_title,
    email: u.email,
    ou: u.org_unit_path.replace(/^\//, ""), // "/Consultants" → "Consultants"; root "/" → ""
    phone: u.phone,
    secondPhone: u.direct_line,
    hours: u.hours,
    photo: u.photo_url,
    active: u.active,
  }));

  return (
    <>
      <PageHeader
        title="Users"
        description={`A read-only copy of Google Workspace, including the Employee_Information custom attributes. To add, change or remove someone, do it in Google Admin, then sync. Click a person to see their signature. ${lastSync ? `Last synced ${when(lastSync)}.` : "Not synced yet."}`}
        actions={<SyncButton />}
      />
      <UsersTable rows={rows} />
    </>
  );
}
