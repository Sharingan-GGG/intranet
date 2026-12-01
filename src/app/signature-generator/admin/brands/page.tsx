import Link from "next/link";
import { PlusIcon } from "lucide-react";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { Badge } from "@/components/signature-generator/ui/badge";
import { buttonVariants } from "@/components/signature-generator/ui/button";
import { Card } from "@/components/signature-generator/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/signature-generator/ui/table";
import { requireAdmin } from "@/lib/signature-generator/auth";
import type { BrandRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";

export default async function BrandsPage() {
  await requireAdmin();
  const brands = await query<BrandRow>("select * from email_signature.brands order by sort_order, name");

  return (
    <>
      <PageHeader
        title="Brands"
        description="A brand is the look of a signature (layout, icons, socials, logo banner), its email domain and its webinar banner. The order here is the order in the brand drop-down."
        actions={
          <Link href="/signature-generator/admin/brands/new" className={buttonVariants()}>
            <PlusIcon data-icon="inline-start" />
            Add brand
          </Link>
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16 pl-4">Order</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Id</TableHead>
              <TableHead>Email domain</TableHead>
              <TableHead>Webinar banner</TableHead>
              <TableHead className="pr-4">Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {brands.map((b) => (
              <TableRow key={b.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{b.sort_order}</TableCell>
                <TableCell className="font-medium">
                  <Link href={`/signature-generator/admin/brands/${b.id}`} className="flex items-center gap-2.5 hover:underline">
                    {/* The brand's card colour, as a quick visual cue */}
                    <span className="size-3 rounded-full ring-1 ring-border"
                      style={{ background: String(b.config.layout?.container?.backgroundColor ?? "transparent") }} />
                    {b.name}
                  </Link>
                </TableCell>
                <TableCell className="font-mono text-xs text-muted-foreground">{b.id}</TableCell>
                <TableCell className="text-muted-foreground">{b.config.emailDomain ? `@${b.config.emailDomain}` : "-"}</TableCell>
                <TableCell>
                  <Badge variant={b.config.webinarBanner?.enabled ? "default" : "outline"}>
                    {b.config.webinarBanner?.enabled ? "On" : "Off"}
                  </Badge>
                </TableCell>
                <TableCell className="pr-4 text-muted-foreground">
                  {new Date(b.updated_at).toLocaleDateString("en-AU", { timeZone: "Australia/Adelaide" })}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
