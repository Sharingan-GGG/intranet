import Link from "next/link";
import { UserPlusIcon, UsersIcon } from "lucide-react";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { Badge } from "@/components/signature-generator/ui/badge";
import { buttonVariants } from "@/components/signature-generator/ui/button";
import { Card } from "@/components/signature-generator/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/signature-generator/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/signature-generator/ui/table";
import { requireAdmin } from "@/lib/signature-generator/auth";
import type { StaffRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";
import { cn } from "@/utilities/ui";
import ImportCsv from "./ImportCsv";
import StaffRowActions from "./StaffRowActions";

export default async function StaffPage() {
  const { role } = await requireAdmin();
  // Active people first, then alphabetical by surname
  const [staff, brands] = await Promise.all([
    query<StaffRow>("select * from email_signature.staff order by active desc, last_name"),
    query<{ id: string; name: string }>("select id, name from email_signature.brands"),
  ]);
  const brandName = new Map(brands.map((b) => [b.id, b.name]));

  return (
    <>
      <PageHeader
        title="Staff"
        description="Everyone with a signature. People appear here when they first save their details, or when you add or import them. Their sign-in is linked automatically the first time they sign in with the same email."
        actions={
          <>
            <ImportCsv />
            <Link href="/signature-generator/admin/staff/new" className={buttonVariants()}>
              <UserPlusIcon data-icon="inline-start" />
              Add person
            </Link>
          </>
        }
      />

      <Card className="py-0">
        {staff.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><UsersIcon /></EmptyMedia>
              <EmptyTitle>No staff yet</EmptyTitle>
              <EmptyDescription>Add someone, or import a CSV.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Sign-in email</TableHead>
                <TableHead>Brand</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((p) => (
                <TableRow key={p.id} className={cn(!p.active && "text-muted-foreground")}>
                  <TableCell className="pl-4 font-medium">
                    <Link href={`/signature-generator/admin/staff/${p.id}`} className="hover:underline">{p.first_name} {p.last_name}</Link>
                    {p.job_title && <span className="block text-xs font-normal text-muted-foreground">{p.job_title}</span>}
                  </TableCell>
                  <TableCell>{p.email}</TableCell>
                  <TableCell>{brandName.get(p.brand_id) ?? p.brand_id}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={p.active ? "secondary" : "outline"}>{p.active ? "Active" : "Inactive"}</Badge>
                      {/* user_id is set the first time the person signs in */}
                      {!p.user_id && <Badge variant="outline">Not signed in yet</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="pr-4">
                    <StaffRowActions id={p.id} active={p.active} linked={Boolean(p.user_id)} canDelete={role === "owner"} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
