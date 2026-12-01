"use client";

import { useActionState, useEffect } from "react";
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/signature-generator/ui/button";
import { Card, CardContent, CardFooter } from "@/components/signature-generator/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/signature-generator/ui/field";
import { Input } from "@/components/signature-generator/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/signature-generator/ui/native-select";
import { Spinner } from "@/components/signature-generator/ui/spinner";
import type { StaffRow } from "@/lib/signature-generator/db";
import { saveStaff, type FormState } from "./actions";

type BrandOption = { id: string; name: string };
type Props = { brands: BrandOption[]; person?: StaffRow }; // no person = adding someone new

/** Used for both adding and editing a person. */
export default function StaffForm({ brands, person }: Props) {
  // useActionState runs saveStaff on submit and gives back its { ok, message }.
  // "pending" is true while the server is working.
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveStaff, null);

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  // Small helper so each text field is one line below
  const field = (name: keyof StaffRow, label: string, type = "text", hint?: string) => (
    <Field>
      <FieldLabel htmlFor={`staff-${name}`}>{label}</FieldLabel>
      <Input id={`staff-${name}`} name={name} type={type} defaultValue={String(person?.[name] ?? "")} />
      {hint && <FieldDescription>{hint}</FieldDescription>}
    </Field>
  );

  return (
    <Card className="max-w-2xl">
      <form action={formAction} className="contents">
        <CardContent>
          {/* The id tells saveStaff to update instead of insert */}
          {person && <input type="hidden" name="id" value={person.id} />}
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="staff-brand">Brand</FieldLabel>
              <NativeSelect id="staff-brand" name="brand_id" className="w-full" defaultValue={person?.brand_id ?? brands[0]?.id}>
                {brands.map((b) => <NativeSelectOption key={b.id} value={b.id}>{b.name}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("first_name", "First name")}
              {field("last_name", "Last name")}
            </div>
            {field("email", "Sign-in email", "email", "The email they sign in with. Their signature shows the brand's alias instead, e.g. name@flatbeds.com.au.")}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("job_title", "Job title")}
              {field("department", "Department", "text", "For your records; not shown in the signature.")}
            </div>
            <FieldSeparator />
            <div className="grid gap-4 sm:grid-cols-2">
              {field("phone", "Phone / main number", "tel")}
              {field("direct_line", "Direct line", "tel")}
            </div>
            {field("hours", "Hours", "text", "Leave blank to use the brand's default hours.")}
            {field("photo_url", "Photo link", "url", "A public https:// link to a square photo.")}
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={pending}>
            {pending ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
            {pending ? "Saving..." : "Save"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
