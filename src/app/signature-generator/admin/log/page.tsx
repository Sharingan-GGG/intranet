import { HistoryIcon } from "lucide-react";
import PageHeader from "@/components/signature-generator/admin/PageHeader";
import { Badge } from "@/components/signature-generator/ui/badge";
import { Card } from "@/components/signature-generator/ui/card";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/signature-generator/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/signature-generator/ui/table";
import { requireAdmin } from "@/lib/signature-generator/auth";
import type { AuditRow } from "@/lib/signature-generator/db";
import { query } from "@/lib/signature-generator/pg";

/**
 * Activity log (build guide Step 16). Every action writes here via logAction().
 * There's deliberately no update/delete policy on audit_log, so entries can't be
 * edited or removed from the app.
 */
export default async function LogPage() {
  await requireAdmin();
  // Newest first; the latest 200 entries are plenty for a quick look
  const rows = await query<AuditRow>("select * from email_signature.audit_log order by created_at desc limit 200");

  return (
    <>
      <PageHeader title="Activity log" description="The latest 200 changes made in the admin portal. Entries can't be edited or removed." />
      <Card className="py-0">
        {rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><HistoryIcon /></EmptyMedia>
              <EmptyTitle>Nothing logged yet</EmptyTitle>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">When</TableHead>
                <TableHead>Who</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>What</TableHead>
                <TableHead className="pr-4">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="align-top">
                  <TableCell className="pl-4 text-muted-foreground tabular-nums">
                    {/* Stored in UTC; shown in Adelaide time */}
                    {new Date(row.created_at).toLocaleString("en-AU", { timeZone: "Australia/Adelaide" })}
                  </TableCell>
                  <TableCell>{row.actor_email}</TableCell>
                  <TableCell><Badge variant="secondary" className="capitalize">{row.action}</Badge></TableCell>
                  <TableCell>
                    <span className="capitalize">{row.entity}</span>
                    {row.entity_id && <span className="block font-mono text-xs text-muted-foreground">{row.entity_id}</span>}
                  </TableCell>
                  <TableCell className="max-w-xs truncate pr-4 font-mono text-xs text-muted-foreground" title={row.details ? JSON.stringify(row.details) : ""}>
                    {row.details ? JSON.stringify(row.details) : ""}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
