"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/types";
import { Notice } from "./ui";

/** Wraps a server action that takes FormData and shows success/error inline. */
export function ActionForm({ action, children, submitLabel = "Save", successText = "Saved.", className }: {
  action: (f: FormData) => Promise<ActionResult>; children: React.ReactNode; submitLabel?: string; successText?: string; className?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<{ ok?: boolean; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className={className ?? "space-y-4"} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setState(null);
      const r = await action(new FormData(e.currentTarget));
      setBusy(false); setState(r.ok ? { ok: true } : { error: r.error });
      if (r.ok) router.refresh();
    }}>
      {children}
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.ok && <Notice tone="ok">{successText}</Notice>}
      <button disabled={busy} className="btn-primary btn-sm">{busy ? "Saving…" : submitLabel}</button>
    </form>
  );
}
