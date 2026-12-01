"use client";

/*
 * THE SIGNATURE BUILDER, for the signed-in person (app/signature-generator/page.tsx).
 * It starts from their saved details, and "Save my details" stores changes in their own
 * staff row (src/lib/accountActions.ts). Brands, including each brand's webinar banner,
 * come from the database and are managed in /signature-generator/admin/brands.
 */
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeftIcon, CheckIcon, PenLineIcon, SaveIcon, SettingsIcon } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/signature-generator/ui/button";
import { Spinner } from "@/components/signature-generator/ui/spinner";
import { saveMyDetails } from "@/lib/signature-generator/accountActions";
import { signatureEmail } from "@/lib/signature-generator/email";
import type { Brand, SignatureData, UpdateFn } from "@/lib/signature-generator/types";
import SignatureForm from "@/components/signature-generator/SignatureForm";
import SignatureTemplate from "@/components/signature-generator/SignatureTemplate";
import ExportButton from "@/components/signature-generator/ExportButton";
import InstructionPanel from "@/components/signature-generator/InstructionPanel";

type Props = {
  brands: Brand[];
  /** Their saved details, or a blank form on the first visit. null only when there are no brands. */
  initialData: SignatureData | null;
  /** The email they signed in with. */
  loginEmail: string;
  /** True once they've saved at least once. */
  hasSaved: boolean;
  /** Shows a link to the admin portal. */
  isAdmin: boolean;
};

export default function SignatureApp({ brands, initialData, loginEmail, hasSaved, isAdmin }: Props) {
  const [data, setData] = useState<SignatureData | null>(initialData);
  // What's stored in the database, to tell whether there are unsaved changes
  const [savedJson, setSavedJson] = useState(() => (hasSaved ? JSON.stringify(initialData) : ""));
  const [saving, startSaving] = useTransition();
  const signatureRef = useRef<HTMLDivElement>(null);
  const update: UpdateFn = (key, value) => setData((prev) => (prev ? { ...prev, [key]: value } : prev));

  // Falls back to the first brand if the chosen one was removed by an admin.
  const brand = brands.find((b) => b.id === data?.brandId) ?? brands[0];

  if (!brand || !data) {
    return <main className="p-8 text-muted-foreground">No brands are set up yet. Please check back soon.</main>;
  }

  // The email always follows the brand: name from the sign-in + the brand's alias domain
  const shown: SignatureData = { ...data, brandId: brand.id, email: signatureEmail(loginEmail, brand) };
  const unsaved = JSON.stringify(shown) !== savedJson;

  function save() {
    startSaving(async () => {
      const result = await saveMyDetails(shown);
      if (result.ok) {
        setSavedJson(JSON.stringify(shown));
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    });
  }

  return (
    <main className="min-h-screen bg-muted/40 lg:grid lg:grid-cols-[460px_minmax(0,1fr)]">
      {/* Left: form */}
      <aside className="border-b bg-background lg:flex lg:h-screen lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-8 p-6 sm:p-8 lg:flex-1 lg:overflow-y-auto">
          <header className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <PenLineIcon className="size-5" />
              </div>
              <div className="flex min-w-0 flex-col gap-0.5">
                <h1 className="text-xl font-semibold tracking-tight">Your email signature</h1>
                <p className="text-sm text-muted-foreground">
                  {hasSaved ? "Your saved details are filled in." : "Fill in your details and save them for next time."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span className="mr-auto truncate" title={loginEmail}>Signed in as {loginEmail}</span>
              {isAdmin && (
                <Link href="/signature-generator/admin" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <SettingsIcon data-icon="inline-start" />
                  Admin
                </Link>
              )}
              <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                <ArrowLeftIcon data-icon="inline-start" />
                Back to intranet
              </Link>
            </div>
          </header>
          <SignatureForm data={shown} brands={brands} brand={brand} onChange={update} loginEmail={loginEmail} />
        </div>

        {/* Save bar: always visible at the bottom of the form */}
        <div className="flex items-center gap-3 border-t bg-background px-6 py-4 sm:px-8">
          <Button onClick={save} disabled={saving || !unsaved}>
            {saving ? <Spinner data-icon="inline-start" /> : unsaved ? <SaveIcon data-icon="inline-start" /> : <CheckIcon data-icon="inline-start" />}
            {saving ? "Saving..." : unsaved ? "Save my details" : "Saved"}
          </Button>
          <span className="text-sm text-muted-foreground">
            {unsaved ? "You have unsaved changes." : "Everything is saved."}
          </span>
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
              <SignatureTemplate ref={signatureRef} data={shown} brand={brand} />
            </div>
          </div>
        </div>
        <ExportButton targetRef={signatureRef} data={shown} brand={brand} />
        <InstructionPanel />
      </section>
    </main>
  );
}
