"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { CheckIcon, CodeIcon, CopyIcon, InfoIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/signature-generator/ui/alert";
import { Button } from "@/components/signature-generator/ui/button";
import type { Brand, SignatureData } from "@/lib/signature-generator/types";

type Props = {
  targetRef: RefObject<HTMLDivElement | null>;
  data: SignatureData;
  brand: Brand;
};

/** Things that must be fixed before the signature can be copied. */
function getProblems(data: SignatureData, brand: Brand): string[] {
  const problems: string[] = [];
  if (!data.fName.trim()) problems.push("First name");
  if (!data.lName.trim()) problems.push("Last name");
  if (!data.email.trim()) problems.push("Email");
  if (brand.layout.phoneMode === "labelled" && !data.directLine.trim())
    problems.push("Direct line (D:)");
  if (data.photo && !data.photo.startsWith("https://"))
    problems.push("Photo link must start with https://");
  return problems;
}

/**
 * Two empty lines put before the signature when it is copied (not shown in the preview).
 * <div><br></div> is how Gmail stores a blank line in its signature box.
 */
const LEADING_BLANK_LINES_HTML = "<div><br></div><div><br></div>";
const LEADING_BLANK_LINES_TEXT = "\n\n";

/** Fallback for browsers without the async Clipboard API: select the HTML in an off-screen copy and copy it. */
function copyBySelection(html: string): boolean {
  const selection = window.getSelection();
  if (!selection) return false;
  const temp = document.createElement("div");
  temp.innerHTML = html;
  temp.style.position = "fixed";
  temp.style.left = "-9999px";
  temp.style.top = "0";
  document.body.appendChild(temp);
  try {
    const range = document.createRange();
    range.selectNodeContents(temp);
    selection.removeAllRanges();
    selection.addRange(range);
    return document.execCommand("copy");
  } finally {
    selection.removeAllRanges();
    temp.remove();
  }
}

export default function ExportButton({ targetRef, data, brand }: Props) {
  // Which button was just used, so it can show a tick for a moment
  const [copied, setCopied] = useState<"signature" | "html" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const problems = getProblems(data, brand);

  useEffect(() => () => clearTimeout(timer.current), []);

  const done = (what: "signature" | "html") => {
    setCopied(what);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 2500);
    toast.success(what === "signature" ? "Signature copied!" : "HTML code copied!", {
      description: "Now paste it into your email signature settings.",
    });
  };

  /** Copies the signature as formatted content, ready to paste into Gmail/Outlook signature settings. */
  const copySignature = async () => {
    const node = targetRef.current;
    if (!node) return;
    const html = LEADING_BLANK_LINES_HTML + node.innerHTML;
    const text = LEADING_BLANK_LINES_TEXT + node.innerText;

    try {
      if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([
          new ClipboardItem({
            "text/html": new Blob([html], { type: "text/html" }),
            "text/plain": new Blob([text], { type: "text/plain" }),
          }),
        ]);
      } else if (!copyBySelection(html)) {
        throw new Error("Copy was blocked by the browser.");
      }
      done("signature");
    } catch {
      // Some browsers refuse ClipboardItem; try the selection method before giving up.
      if (copyBySelection(html)) done("signature");
      else toast.error("Couldn't copy. Select the signature preview and press Ctrl+C instead.");
    }
  };

  /** Copies the raw HTML code, for email clients that take HTML (or for IT). */
  const copyHtml = async () => {
    const node = targetRef.current;
    if (!node) return;
    try {
      await navigator.clipboard.writeText(LEADING_BLANK_LINES_HTML + node.innerHTML);
      done("html");
    } catch {
      toast.error("Couldn't copy the HTML code. Please try again.");
    }
  };

  const disabled = problems.length > 0;

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button size="lg" onClick={copySignature} disabled={disabled} className="px-4">
          {copied === "signature" ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
          {copied === "signature" ? "Copied!" : "Copy signature"}
        </Button>
        <Button size="lg" variant="outline" onClick={copyHtml} disabled={disabled}>
          {copied === "html" ? <CheckIcon data-icon="inline-start" /> : <CodeIcon data-icon="inline-start" />}
          {copied === "html" ? "Copied!" : "Copy HTML code"}
        </Button>
      </div>

      {disabled && (
        <Alert className="w-fit max-w-full">
          <InfoIcon />
          <AlertDescription>Please fill in: {problems.join(", ")}.</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
