"use client";

/*
 * THE SIGNATURE BUILDER, for the signed-in person (app/signature-generator/page.tsx).
 * Their details come from their Google Workspace profile and are read-only; only the brand
 * can be picked, and the browser remembers the last pick. Brands, including each brand's
 * webinar banner, come from the database and are managed in /signature-generator/admin/brands.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, InfoIcon, SettingsIcon } from "lucide-react";
import { buttonVariants } from "@/components/signature-generator/ui/button";
import { staffToData, type Person } from "@/lib/signature-generator/db";
import type { Brand } from "@/lib/signature-generator/types";
import SignatureForm from "@/components/signature-generator/SignatureForm";
import SignatureTemplate from "@/components/signature-generator/SignatureTemplate";
import ExportButton from "@/components/signature-generator/ExportButton";
import InstructionPanel from "@/components/signature-generator/InstructionPanel";

type Props = {
  brands: Brand[];
  /** Their Workspace details. */
  person: Person;
  /** The email they signed in with. */
  loginEmail: string;
  /** A warning to show above the form (Workspace unreachable, profile not found). */
  notice: string | null;
  /** Shows a link to the admin portal. */
  isAdmin: boolean;
  /** Set when an admin is looking at someone else's signature (/signature-generator/<name>). */
  viewing?: { name: string };
};

const BRAND_KEY = "signature-generator:brand"; // per-browser convenience only

export default function SignatureApp({ brands, person, loginEmail, notice, isAdmin, viewing }: Props) {
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const signatureRef = useRef<HTMLDivElement>(null);

  // Restore the last brand picked in this browser (after mount, so server and client HTML match)
  useEffect(() => {
    try {
      const saved = localStorage.getItem(BRAND_KEY);
      if (saved && brands.some((b) => b.id === saved)) setBrandId(saved);
    } catch {}
  }, [brands]);

  function pickBrand(id: string) {
    setBrandId(id);
    try { localStorage.setItem(BRAND_KEY, id); } catch {}
  }

  // Falls back to the first brand if the remembered one was removed by an admin.
  const brand = brands.find((b) => b.id === brandId) ?? brands[0];
  if (!brand) {
    return <main className="p-8 text-muted-foreground">No brands are set up yet. Please check back soon.</main>;
  }
  const data = staffToData(person, brand);

  return (
    <main className="min-h-screen bg-muted/40 lg:grid lg:grid-cols-[460px_minmax(0,1fr)]">
      {/* Left: details */}
      <aside className="border-b bg-background lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-8 p-6 sm:p-8 lg:flex-1 lg:overflow-y-auto">
          <header className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/ctg-icon.png" alt="Complex Travel Group" className="size-10 shrink-0 rounded-xl" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <h1 className="text-xl font-semibold tracking-tight">
                  {viewing ? `${viewing.name}'s email signature` : "Your email signature"}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {viewing ? "Admin view. Their details come from their Google profile." : "Your details come from your Google profile."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="mr-auto truncate" title={loginEmail}>{viewing ? loginEmail : `Signed in as ${loginEmail}`}</span>
              {viewing ? (
                <Link href="/signature-generator/admin/users" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  Back to users
                </Link>
              ) : isAdmin && (
                <Link href="/signature-generator/admin" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <SettingsIcon data-icon="inline-start" />
                  Admin
                </Link>
              )}
              {!viewing && (
                <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <ArrowLeftIcon data-icon="inline-start" />
                  Back to intranet
                </Link>
              )}
            </div>
            {notice && (
              <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                <InfoIcon className="mt-0.5 size-4 shrink-0" />
                {notice}
              </p>
            )}
          </header>
          <SignatureForm data={data} brands={brands} brand={brand} onBrandChange={pickBrand} loginEmail={loginEmail} />
        </div>
      </aside>

      {/* Right: signature preview + actions */}
      <section className="flex flex-col items-center gap-6 p-4 sm:p-8 lg:h-screen lg:overflow-y-auto">
        {/* A mock email window, so the signature is seen in context */}
        <div className="w-full max-w-170 overflow-hidden rounded-xl bg-background shadow-sm ring-1 ring-foreground/10">
          <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="ml-2 text-xs font-medium text-muted-foreground">Signature preview · {brand.name}</span>
          </div>
          <div className="overflow-x-auto bg-white p-4 sm:p-6">
            {/* Same width as the signature, so it sits centred */}
            <div className="mx-auto w-full" style={{ maxWidth: brand.layout.container.maxWidth }}>
              <SignatureTemplate ref={signatureRef} data={data} brand={brand} />
            </div>
          </div>
        </div>
        <ExportButton targetRef={signatureRef} data={data} brand={brand} />
        <InstructionPanel />
      </section>
    </main>
  );
}
