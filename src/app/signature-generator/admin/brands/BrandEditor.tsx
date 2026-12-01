"use client";

import { useMemo, useState, useTransition } from "react";
import { CircleAlertIcon, SaveIcon, Trash2Icon, TriangleAlertIcon } from "lucide-react";
import { toast } from "sonner";
import ConfirmButton from "@/components/signature-generator/ConfirmButton";
import SignatureTemplate from "@/components/signature-generator/SignatureTemplate";
import { Alert, AlertDescription, AlertTitle } from "@/components/signature-generator/ui/alert";
import { Badge } from "@/components/signature-generator/ui/badge";
import { Button } from "@/components/signature-generator/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/signature-generator/ui/card";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/signature-generator/ui/field";
import { Input } from "@/components/signature-generator/ui/input";
import { Separator } from "@/components/signature-generator/ui/separator";
import { Spinner } from "@/components/signature-generator/ui/spinner";
import { Switch } from "@/components/signature-generator/ui/switch";
import { Textarea } from "@/components/signature-generator/ui/textarea";
import { signatureEmail } from "@/lib/signature-generator/email";
import type { Brand, SignatureData, WebinarBanner } from "@/lib/signature-generator/types";
import { validateBrand } from "@/lib/signature-generator/validateBrand";
import { deleteBrand, saveBrand, type BrandSaveResult } from "./actions";

// Fake person for the preview
const SAMPLE: SignatureData = {
  brandId: "", fName: "Sample", lName: "Person", title: "Travel Consultant", email: "sample@complextravel.com.au",
  phone: "1300 318 227", directLine: "08 8000 0000", hours: "", photo: null,
};

type Json = Record<string, unknown>;

type Props = { brand: Brand; sortOrder: number; isNew: boolean; canDelete: boolean };

/**
 * Edits a brand with a live preview. The everyday settings (email domain, webinar banner)
 * have their own fields; everything else is edited as JSON. Both change the same JSON,
 * which re-validates on every keystroke (in the browser), and again on the server when you save.
 */
export default function BrandEditor({ brand, sortOrder, isNew, canDelete }: Props) {
  const [json, setJson] = useState(() => JSON.stringify(brand, null, 2));
  const [order, setOrder] = useState(sortOrder);
  const [serverErrors, setServerErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  // Recomputed only when the text changes. A broken draft keeps the last good preview hidden.
  const check = useMemo(() => {
    try {
      return validateBrand(JSON.parse(json));
    } catch (e) {
      return { ok: false as const, errors: [`JSON: ${(e as Error).message}`] };
    }
  }, [json]);

  // The JSON as an object, for the simple fields below. null while the JSON is broken.
  const parsed = useMemo((): Json | null => {
    try {
      const v = JSON.parse(json);
      return v && typeof v === "object" && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  }, [json]);
  const banner = (parsed?.webinarBanner ?? {}) as Partial<WebinarBanner>;

  /** Changes one setting in the JSON, keeping everything else as it is. */
  function patch(change: (b: Json) => Json) {
    if (parsed) setJson(JSON.stringify(change(parsed), null, 2));
  }
  function patchBanner(change: Partial<WebinarBanner>) {
    patch((b) => ({ ...b, webinarBanner: { enabled: false, ...banner, ...change } }));
  }
  function setDomain(value: string) {
    patch((b) => {
      const rest = { ...b };
      delete rest.emailDomain;
      return value ? { ...rest, emailDomain: value } : rest;
    });
  }

  function report(result: BrandSaveResult) {
    setServerErrors(result.errors ?? []);
    if (result.ok) toast.success(result.message);
    else toast.error(result.message);
  }

  function save() {
    startTransition(async () => report(await saveBrand(isNew ? null : brand.id, order, json)));
  }

  function remove() {
    startTransition(async () => report(await deleteBrand(brand.id)));
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,620px)]">
      <Card>
        <CardHeader>
          <CardTitle>Brand settings</CardTitle>
          <CardDescription>Field reference: the Brand type in src/lib/types.ts. Images must be public https:// links.</CardDescription>
          <CardAction>
            {check.ok ? <Badge variant="secondary">Valid</Badge> : <Badge variant="destructive">{check.errors.length} problem{check.errors.length === 1 ? "" : "s"}</Badge>}
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field orientation="horizontal" className="w-fit">
            <FieldLabel htmlFor="brand-order">Order in drop-down</FieldLabel>
            <Input id="brand-order" type="number" value={order} onChange={(e) => setOrder(Number(e.target.value))} className="w-20" />
          </Field>

          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel htmlFor="brand-domain">Email domain</FieldLabel>
              <Input id="brand-domain" value={String(parsed?.emailDomain ?? "")} disabled={!parsed}
                placeholder="flatbeds.com.au" onChange={(e) => setDomain(e.target.value.trim())} />
              <FieldDescription>
                Someone signed in as name@complextravel.com.au gets name@{String(parsed?.emailDomain || "this domain")} in
                this brand&apos;s signature. Leave blank to show their sign-in email.
              </FieldDescription>
            </Field>

            <Separator />

            <FieldLabel htmlFor="brand-webinar">
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldTitle>Webinar banner</FieldTitle>
                  <FieldDescription>Shown above the logo banner in every signature for this brand.</FieldDescription>
                </FieldContent>
                <Switch id="brand-webinar" checked={Boolean(banner.enabled)} disabled={!parsed}
                  onCheckedChange={(on) => patchBanner({ enabled: on })} />
              </Field>
            </FieldLabel>
            <Field>
              <FieldLabel htmlFor="brand-webinar-image">Banner image link</FieldLabel>
              <Input id="brand-webinar-image" value={banner.image ?? ""} disabled={!parsed}
                placeholder="https://complextravel.com.au/assets/email-signature/…/WebinarBanner.png"
                onChange={(e) => patchBanner({ image: e.target.value.trim() || undefined })} />
              <FieldDescription>A public https:// image link. Needed while the banner is on.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="brand-webinar-link">Banner click-through link</FieldLabel>
              <Input id="brand-webinar-link" value={banner.link ?? ""} disabled={!parsed}
                placeholder={String(parsed?.website ?? "https://")}
                onChange={(e) => patchBanner({ link: e.target.value.trim() || undefined })} />
              <FieldDescription>Where people go when they click the banner, e.g. the webinar sign-up page.</FieldDescription>
            </Field>
          </FieldGroup>

          <Separator />
          <FieldLabel htmlFor="brand-json">All settings (JSON)</FieldLabel>
          <Textarea id="brand-json" value={json} onChange={(e) => setJson(e.target.value)} spellCheck={false}
            aria-invalid={!check.ok} className="h-[50vh] resize-y font-mono text-xs leading-relaxed" />
          {!check.ok && (
            <Alert>
              <TriangleAlertIcon />
              <AlertTitle>Fix these to save</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">{check.errors.map((e) => <li key={e}>{e}</li>)}</ul>
              </AlertDescription>
            </Alert>
          )}
          {serverErrors.length > 0 && (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>The server rejected it</AlertTitle>
              <AlertDescription>
                <ul className="list-disc pl-4">{serverErrors.map((e) => <li key={e}>{e}</li>)}</ul>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
        <CardFooter className="gap-2">
          <Button onClick={save} disabled={pending || !check.ok}>
            {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
            {pending ? "Saving..." : isNew ? "Create brand" : "Save"}
          </Button>
          {!isNew && canDelete && (
            <ConfirmButton variant="ghost" destructive disabled={pending} className="ml-auto" onConfirm={remove}
              title={`Delete brand "${brand.name}"?`} description="This can't be undone." confirmLabel="Delete">
              <Trash2Icon data-icon="inline-start" />
              Delete brand
            </ConfirmButton>
          )}
        </CardFooter>
      </Card>

      <Card className="xl:sticky xl:top-8">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>Updates as you type.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-lg border bg-white p-4">
            {check.ok ? (
              <div style={{ maxWidth: check.brand.layout.container.maxWidth }}>
                <SignatureTemplate brand={check.brand}
                  data={{ ...SAMPLE, brandId: check.brand.id, email: signatureEmail(SAMPLE.email, check.brand) }} />
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Fix the problems on the left to see the preview.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
