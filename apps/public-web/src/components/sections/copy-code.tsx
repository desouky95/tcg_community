"use client";

import { Button } from "@tcg/ui-web/components/primitives/button";
import { useEffect, useRef, useState } from "react";

type Status = "idle" | "copied" | "manual";

const copy = {
  en: { idle: "Copy code", copied: "Copied", manual: "Couldn't copy automatically. The code is selected: press and hold it to copy." },
  ar: { idle: "انسخ الكود", copied: "تم النسخ", manual: "تعذّر النسخ تلقائيًا. الكود متحدد: اضغط عليه مطولاً للنسخ." },
} as const;

/** Navy chip: the code in lime, a paper copy button that confirms in place. */
export function CopyCode({ code, locale }: { code: string; locale: "en" | "ar" }) {
  const [status, setStatus] = useState<Status>("idle");
  const codeRef = useRef<HTMLElement>(null);
  const t = copy[locale];

  // "Copied" is a moment, not a state: return to the action so the code can be copied again.
  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  function selectCode() {
    const node = codeRef.current;
    const selection = window.getSelection();
    if (!node || !selection) return;
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      // In-app browsers (Instagram, Facebook, TikTok) often block the Clipboard API.
      selectCode();
      // shortcut: execCommand is deprecated but still the only copy path in those webviews; drop it when they support the Clipboard API.
      setStatus(document.execCommand("copy") ? "copied" : "manual");
    }
  }

  const copied = status === "copied";
  return (
    <div>
      <div className="inline-flex h-14 items-center gap-3 rounded-lg bg-primary-700 ps-4 pe-1.5">
        <b ref={codeRef} className="font-display text-lg font-bold tracking-[0.08em] text-signature-lime-500 select-all selection:bg-paper-50 selection:text-primary-700" dir="ltr">{code}</b>
        <Button
          size="sm"
          onClick={() => void onCopy()}
          className={`min-w-[6.5rem] font-display text-sm font-semibold text-primary-700 hover:border-signature-lime-500 hover:bg-signature-lime-500 ${copied ? "border-signature-lime-500 bg-signature-lime-500" : "border-paper-50 bg-paper-50"}`}
        >
          {copied ? t.copied : t.idle}
        </Button>
      </div>
      {/* Always mounted so screen readers hear the change; only the manual hint takes visible space. */}
      <p role="status" className={status === "manual" ? "mt-2 max-w-[34ch] text-sm" : "sr-only"}>
        {status === "manual" ? t.manual : copied ? t.copied : ""}
      </p>
    </div>
  );
}
