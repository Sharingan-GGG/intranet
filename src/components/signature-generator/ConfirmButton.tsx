"use client";

import { useState, type ReactNode } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/signature-generator/ui/alert-dialog";
import { Button } from "@/components/signature-generator/ui/button";

type Props = {
  /** The trigger button's content. */
  children: ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon-sm";
  /** Style the confirm button as dangerous. */
  destructive?: boolean;
  disabled?: boolean;
  className?: string;
};

/** A button that asks "are you sure?" in a dialog before running onConfirm. */
export default function ConfirmButton({
  children, title, description, confirmLabel, onConfirm,
  variant = "outline", size = "default", destructive = false, disabled, className,
}: Props) {
  const [open, setOpen] = useState(false);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger disabled={disabled} render={<Button variant={variant} size={size} className={className} />}>
        {children}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"}
            onClick={() => { setOpen(false); onConfirm(); }}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
