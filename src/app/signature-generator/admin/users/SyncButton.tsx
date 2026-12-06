"use client";

import { useTransition } from "react";
import { RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/signature-generator/ui/button";
import { Spinner } from "@/components/signature-generator/ui/spinner";
import { syncUsers } from "./actions";

export default function SyncButton() {
  const [pending, start] = useTransition();
  return (
    <Button disabled={pending} onClick={() => start(async () => {
      const r = await syncUsers();
      if (r.ok) toast.success(r.message);
      else toast.error(r.message);
    })}>
      {pending ? <Spinner data-icon="inline-start" /> : <RefreshCwIcon data-icon="inline-start" />}
      {pending ? "Syncing..." : "Sync from Workspace"}
    </Button>
  );
}
