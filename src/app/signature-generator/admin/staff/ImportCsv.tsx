"use client";

import Papa from "papaparse";
import { useRef, useTransition } from "react";
import { FileUpIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/signature-generator/ui/button";
import { Spinner } from "@/components/signature-generator/ui/spinner";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/signature-generator/ui/tooltip";
import { importStaff } from "./actions";

const COLUMNS = "brand_id, first_name, last_name, email, job_title, department, phone, direct_line, hours, photo_url";

export default function ImportCsv() {
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    // header: true → uses the first line as column names, so each row becomes an
    // object like { first_name: "Kenny", email: "..." }. Parsing happens in the
    // browser; only the rows are sent to the server.
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(), // tolerate "Email " or "EMAIL"
      complete: (result) =>
        startTransition(async () => {
          const res = await importStaff(result.data);
          if (!res) return;
          if (res.ok) toast.success(res.message);
          else toast.error(res.message);
        }),
    });
    e.target.value = ""; // lets you pick the same file again after fixing it
  }

  return (
    <>
      <input ref={fileRef} type="file" accept=".csv" onChange={onFile} className="hidden" />
      <Tooltip>
        <TooltipTrigger render={<Button variant="outline" disabled={pending} onClick={() => fileRef.current?.click()} />}>
          {pending ? <Spinner data-icon="inline-start" /> : <FileUpIcon data-icon="inline-start" />}
          {pending ? "Importing..." : "Import CSV"}
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          Columns: {COLUMNS}. Existing emails are updated, not duplicated.
        </TooltipContent>
      </Tooltip>
    </>
  );
}
