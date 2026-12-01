"use client";

import {
  Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet,
} from "@/components/signature-generator/ui/field";
import { Input } from "@/components/signature-generator/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/signature-generator/ui/native-select";
import { Textarea } from "@/components/signature-generator/ui/textarea";
import type { Brand, SignatureData, UpdateFn } from "@/lib/signature-generator/types";

type Props = {
  data: SignatureData;
  brands: Brand[];
  brand: Brand;
  onChange: UpdateFn;
  /** The sign-in email. The signature email is built from it (see src/lib/email.ts). */
  loginEmail: string;
};

/** One labelled text box, with an optional hint and error. */
function TextField(props: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  hint?: string;
  error?: string | false;
}) {
  return (
    <Field data-invalid={props.error ? true : undefined}>
      <FieldLabel htmlFor={props.id}>
        {props.label}
        {props.required && <span className="-ml-1 text-destructive">*</span>}
      </FieldLabel>
      <Input
        id={props.id}
        type={props.type ?? "text"}
        value={props.value}
        placeholder={props.placeholder}
        required={props.required}
        aria-invalid={props.error ? true : undefined}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {props.error ? <FieldError>{props.error}</FieldError> : props.hint && <FieldDescription>{props.hint}</FieldDescription>}
    </Field>
  );
}

export default function SignatureForm({ data, brands, brand, onChange, loginEmail }: Props) {
  const notHttps = (link: string | null) => Boolean(link) && !link!.startsWith("https://") && "The link must start with https://";

  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="sig-brand">Brand</FieldLabel>
        <NativeSelect
          id="sig-brand"
          className="w-full"
          value={data.brandId}
          onChange={(e) => onChange("brandId", e.target.value)}
        >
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
            <TextField id="sig-first" label="First name" required value={data.fName} onChange={(v) => onChange("fName", v)} />
            <TextField id="sig-last" label="Last name" required value={data.lName} onChange={(v) => onChange("lName", v)} />
          </div>
          <TextField id="sig-title" label="Job title" value={data.title} onChange={(v) => onChange("title", v)}
            placeholder="Travel Consultant" hint="Use the title in your employment contract." />
          <TextField id="sig-photo" label="Photo link (optional)" value={data.photo ?? ""}
            onChange={(v) => onChange("photo", v.trim() || null)}
            placeholder="https://complextravel.com.au/assets/email-signature/…/you.png"
            hint="A public https:// link to a square photo. Ask IT to upload yours if it isn't there yet."
            error={notHttps(data.photo)} />
        </FieldGroup>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Contact details</FieldLegend>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="sig-email">Email</FieldLabel>
            <Input id="sig-email" type="email" value={data.email} readOnly className="bg-muted/50" />
            <FieldDescription>
              {brand.emailDomain
                ? <>Your {brand.name} address, from your sign-in ({loginEmail}).</>
                : <>Your sign-in email. {brand.name} has no email alias set.</>}
            </FieldDescription>
          </Field>
          {brand.layout.phoneMode === "labelled" ? (
            <>
              <TextField id="sig-direct" label="Direct line (D:)" type="tel" required value={data.directLine}
                onChange={(v) => onChange("directLine", v)} placeholder="08 8123 7123"
                hint={`Your direct number. Shown as "D:".`}
                error={!data.directLine.trim() && "Direct line is required."} />
              <TextField id="sig-main" label="Main number (P:) (optional)" type="tel" value={data.phone}
                onChange={(v) => onChange("phone", v)} placeholder={brand.mainPhone ?? "1300 318 227 (Option 2)"}
                hint={`Shown as "P:". Leave blank to hide it.`} />
            </>
          ) : (
            <>
              <TextField id="sig-phone" label="Phone" type="tel" value={data.phone} onChange={(v) => onChange("phone", v)}
                placeholder="08 8133 1083" hint="Your office number; ask IT if you're unsure." />
              <TextField id="sig-second" label="Second number (optional)" type="tel" value={data.directLine}
                onChange={(v) => onChange("directLine", v)} placeholder={brand.mainPhone ?? "+61 400 000 000"}
                hint={`Shown on the same line after a "|". Leave blank to hide it.`} />
            </>
          )}
          <Field>
            <FieldLabel htmlFor="sig-hours">Hours (optional)</FieldLabel>
            <Textarea
              id="sig-hours"
              rows={2}
              value={data.hours}
              placeholder={brand.hours ?? "Mon & Tue 9am - 5pm\nWednesday 9am - 12pm AWST"}
              onChange={(e) => onChange("hours", e.target.value)}
            />
            <FieldDescription>
              {brand.hours
                ? `Leave blank to use the brand's hours (${brand.hours}). Fill in only if yours are different, e.g. part-time.`
                : "Leave blank to hide. Press Enter for a new line."}
            </FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </FieldGroup>
  );
}
