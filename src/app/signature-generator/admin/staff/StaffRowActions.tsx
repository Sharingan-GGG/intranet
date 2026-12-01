"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { MoreHorizontalIcon, PencilIcon, PowerIcon, Trash2Icon, UnlinkIcon } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/signature-generator/ui/alert-dialog";
import { Button } from "@/components/signature-generator/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/signature-generator/ui/dropdown-menu";
import { deleteStaff, setStaffActive, unlinkStaffLogin } from "./actions";

type Props = { id: string; active: boolean; linked: boolean; canDelete: boolean };

/** The "…" menu on each staff row. */
export default function StaffRowActions({ id, active, linked, canDelete }: Props) {
  // useTransition shows a pending state while a server action runs
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger disabled={pending} render={<Button variant="ghost" size="icon-sm" aria-label="More actions" />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuGroup>
            <DropdownMenuItem render={<Link href={`/signature-generator/admin/staff/${id}`} />}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
            {/* For when someone's sign-in account was recreated: the next sign-in with
                the same email links the row again */}
            <DropdownMenuItem disabled={!linked} onClick={() => startTransition(() => unlinkStaffLogin(id))}>
              <UnlinkIcon />
              Unlink sign-in
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => startTransition(() => setStaffActive(id, !active))}>
              <PowerIcon />
              {active ? "Deactivate" : "Reactivate"}
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {canDelete && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2Icon />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this person permanently?</AlertDialogTitle>
            <AlertDialogDescription>This can&apos;t be undone. Deactivating keeps their details instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive"
              onClick={() => { setConfirmDelete(false); startTransition(() => deleteStaff(id)); }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
