"use client";

import { useState } from "react";

export default function PromoCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="inline-flex items-center gap-2 rounded-lg border border-dashed border-current/40 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] transition hover:bg-white/10"
      title="Copy this code"
    >
      {copied ? "Copied" : code}
      <span aria-hidden className="text-[10px] opacity-60">
        ⧉
      </span>
    </button>
  );
}
