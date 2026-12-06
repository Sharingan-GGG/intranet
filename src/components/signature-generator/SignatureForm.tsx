"use client";

import {
  Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet,
} from "@/components/signature-generator/ui/field";
import { Input } from "@/components/signature-generator/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/signature-generator/ui/native-select";
import { Textarea } from "@/components/signature-generator/ui/textarea";
import type { Brand, SignatureData } from "@/lib/signature-generator/types";

type Props = {
  data: SignatureData;
  brands: Brand[];
  brand: Brand;
  onBrandChange: (brandId: string) => void;
  /** The sign-in email. The signature email is built from it (see src/lib/email.ts). */
  loginEmail: string;
};

/** One read-only value from the person's Google profile. */
function ReadOnlyField({ id, label, value, hint }: { id: string; label: string; value: string; hint?: string }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} value={value} readOnly placeholder="Not set" className="bg-muted/50" />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );
}

/** The brand picker plus the person's Workspace details (read-only: they're fixed in Google Admin). */
export default function SignatureForm({ data, brands, brand, onBrandChange, loginEmail }: Props) {
  const labelled = brand.layout.phoneMode === "labelled";

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="sig-brand">Brand</FieldLabel>
        <NativeSelect id="sig-brand" className="w-full" value={data.brandId} onChange={(e) => onBrandChange(e.target.value)}>
          {brands.map((b) => (
            <NativeSelectOption key={b.id} value={b.id}>{b.name}</NativeSelectOption>
          ))}
        </NativeSelect>
        <FieldDescription>Your email address changes to match the brand.</FieldDescription>
      </Field>

      <FieldSet>
        <FieldLegend>About you</FieldLegend>
        <FieldGroup className="gap-4">
          <div className="grid grid-cols-2 gap-3">
            <ReadOnlyField id="sig-first" label="First name" value={data.fName} />
            <ReadOnlyField id="sig-last" label="Last name" value={data.lName} />
          </div>
          <ReadOnlyField id="sig-title" label="Job title" value={data.title} />
          <ReadOnlyField id="sig-photo" label="Photo link" value={data.photo ?? ""} />
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Contact details</FieldLegend>
        <FieldGroup className="gap-4">
          <ReadOnlyField id="sig-email" label="Email" value={data.email}
            hint={brand.emailDomain
              ? `Your ${brand.name} address, from your sign-in (${loginEmail}).`
              : `Your sign-in email. ${brand.name} has no email alias set.`} />
          {labelled ? (
            <>
              <ReadOnlyField id="sig-direct" label="Direct line (D:)" value={data.directLine} hint="Your work phone." />
              <ReadOnlyField id="sig-main" label="Main number (P:)" value={data.phone} hint={`${brand.name}'s main number.`} />
            </>
          ) : (
            <>
              <ReadOnlyField id="sig-phone" label="Phone" value={data.phone} hint="Your work phone." />
              <ReadOnlyField id="sig-second" label="Second number" value={data.directLine} />
            </>
          )}
          <Field>
            <FieldLabel htmlFor="sig-hours">Hours</FieldLabel>
            <Textarea id="sig-hours" rows={2} readOnly value={data.hours} placeholder={brand.hours ?? "Not set"} className="bg-muted/50" />
            {!data.hours && brand.hours && <FieldDescription>Using {brand.name}&apos;s hours.</FieldDescription>}
          </Field>
        </FieldGroup>
      </FieldSet>

      <p className="text-sm text-muted-foreground">
        Wrong or missing? Ask IT to update your Google profile. Changes show here the next time you open this page.
      </p>
    </FieldGroup>
  );
}
