import Link from "next/link";
import { ArrowLeftIcon, PenLineIcon } from "lucide-react";
import { Badge } from "@/components/signature-generator/ui/badge";
import { buttonVariants } from "@/components/signature-generator/ui/button";
import { Separator } from "@/components/signature-generator/ui/separator";
import { requireAdmin } from "@/lib/signature-generator/auth";
import AdminNav from "./AdminNav";

/** Wraps every page inside /signature-generator/admin with the side menu. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Not signed in → /login. Signed in but not an admin → back to their own signature
  const { email, role } = await requireAdmin();

  const backLink = (
    <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-full justify-start" })}>
      <ArrowLeftIcon data-icon="inline-start" />
      Back to intranet
    </Link>
  );

  return (
    <div className="min-h-screen bg-muted/40 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 border-b bg-sidebar p-4 lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-2.5 px-2 py-1">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <PenLineIcon className="size-4" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Signatures</p>
              <p className="text-xs text-muted-foreground">Admin portal</p>
            </div>
          </div>
          {/* On small screens the account area is hidden, so the way back lives up here */}
          <div className="lg:hidden">{backLink}</div>
        </div>

        <AdminNav />

        <div className="mt-auto hidden flex-col gap-3 lg:flex">
          <Separator />
          <div className="flex flex-col gap-1.5 px-2">
            <p className="truncate text-sm font-medium" title={email}>{email}</p>
            <Badge variant="secondary" className="capitalize">{role}</Badge>
          </div>
          {backLink}
        </div>
      </aside>
      <main className="min-w-0 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
