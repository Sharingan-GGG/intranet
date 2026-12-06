import Link from "next/link";
import { ArrowUpRightIcon, PaletteIcon, TriangleAlertIcon, UsersIcon } from "lucide-react";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { Alert, AlertDescription } from "@/components/signature-generator/ui/alert";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/signature-generator/ui/card";
import { requireAdmin } from "@/lib/signature-generator/auth";
import { query } from "@/lib/signature-generator/pg";

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { error } = await searchParams;

  const [counts] = await query<{ staff: number; brands: number }>(
    "select (select count(*) from email_signature.staff where active)::int as staff," +
      " (select count(*) from email_signature.brands)::int as brands",
  );

  const cards = [
    { label: "Active users", value: counts.staff, href: "/signature-generator/admin/users", icon: UsersIcon },
    { label: "Brands", value: counts.brands, href: "/signature-generator/admin/brands", icon: PaletteIcon },
  ];

  return (
    <>
      <PageHeader title="Dashboard" description="An overview of users and brands." />
      {error === "owner-only" && (
        <Alert>
          <TriangleAlertIcon />
          <AlertDescription>That action is for owners only.</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, href, icon: Icon }) => (
          <Link key={label} href={href} className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
            <Card className="transition-shadow group-hover:shadow-md">
              <CardHeader>
                <CardDescription className="flex items-center gap-2">
                  <Icon className="size-4" />
                  {label}
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
                <CardAction>
                  <ArrowUpRightIcon className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </CardAction>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
