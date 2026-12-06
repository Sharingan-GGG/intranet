"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchIcon, UsersIcon } from "lucide-react";
import { Badge } from "@/components/signature-generator/ui/badge";
import { Card } from "@/components/signature-generator/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/signature-generator/ui/empty";
import { Input } from "@/components/signature-generator/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/signature-generator/ui/table";
import { profilePath } from "@/lib/signature-generator/paths";
import { cn } from "@/utilities/ui";

export type UserListRow = {
  id: string;
  name: string;
  jobTitle: string;
  email: string;
  /** OU without the leading "/"; "" for the root OU. */
  ou: string;
  phone: string;
  secondPhone: string;
  hours: string;
  photo: string;
  active: boolean;
};

/** The Users table with a search box. Clicking a row opens that person's signature. */
export default function UsersTable({ rows }: { rows: UserListRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = words.length
    ? rows.filter((r) => {
        const text = `${r.name} ${r.jobTitle} ${r.email} ${r.ou} ${r.phone} ${r.secondPhone}`.toLowerCase();
        return words.every((w) => text.includes(w));
      })
    : rows;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} className="pl-8"
            placeholder="Search name, title, email, OU, phone" aria-label="Search users" />
        </div>
        <span className="text-sm text-muted-foreground">
          {words.length ? `${shown.length} of ${rows.length}` : `${rows.length} users`}
        </span>
      </div>

      <Card className="py-0">
        {shown.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><UsersIcon /></EmptyMedia>
              <EmptyTitle>{rows.length ? "No matches" : "No users yet"}</EmptyTitle>
              <EmptyDescription>
                {rows.length ? "Try a different search." : "Press Sync from Workspace to copy everyone in."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>OU</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Second phone</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Photo</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map((u) => {
                const href = profilePath(u.email);
                return (
                  <TableRow key={u.id} onClick={() => router.push(href)}
                    className={cn("cursor-pointer", !u.active && "text-muted-foreground")}>
                    <TableCell className="pl-4 font-medium">
                      {/* A real link too, so the row works from the keyboard and opens in a new tab */}
                      <Link href={href} className="hover:underline" onClick={(e) => e.stopPropagation()}>
                        {u.name || u.email}
                      </Link>
                      {u.jobTitle && <span className="block text-xs font-normal text-muted-foreground">{u.jobTitle}</span>}
                    </TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.ou || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{u.phone}</TableCell>
                    <TableCell className="whitespace-nowrap">{u.secondPhone}</TableCell>
                    <TableCell className="max-w-48 whitespace-pre-line">{u.hours}</TableCell>
                    <TableCell>
                      <Thumbnail src={u.photo} />
                    </TableCell>
                    <TableCell className="pr-4">
                      <Badge variant={u.active ? "secondary" : "outline"}>{u.active ? "Active" : "Inactive"}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

const FALLBACK = "/ctg-icon.png";

/** The person's photo, or the CTG icon when there is none or it fails to load. */
function Thumbnail({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src && !failed ? src : FALLBACK}
      onError={() => setFailed(true)}
      alt=""
      referrerPolicy="no-referrer"
      loading="lazy"
      className="size-8 rounded-full object-cover"
    />
  );
}
