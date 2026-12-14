"use client";
import { useRef, useState } from "react";
import { submitReport } from "@/actions/social";
import { FlagIcon } from "./Icons";
import { Notice } from "./ui";

const REASONS = [
  ["scam", "Looks like a scam"], ["prohibited", "Prohibited item"], ["misleading", "Misleading photos or description"],
  ["duplicate", "Duplicate / spam"], ["harassment", "Harassment or abuse"], ["other", "Something else"],
] as const;

export function ReportDialog({ listingId, userId, label = "Report listing", className }: { listingId?: string; userId?: string; label?: string; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<{ ok?: boolean; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    const r = await submitReport({ listingId, userId, reason: f.get("reason"), details: f.get("details") ?? "" });
    setBusy(false);
    setState(r.ok ? { ok: true } : { error: r.error });
  }

  return (
    <>
      <button type="button" onClick={() => { setState(null); ref.current?.showModal(); }} className={className ?? "inline-flex items-center gap-1.5 text-sm text-ink-mute hover:text-loop-deep"}>
        <FlagIcon className="h-4 w-4" />{label}
      </button>
      <dialog ref={ref} className="w-[min(92vw,440px)] rounded-card border border-line bg-card p-0 text-ink backdrop:bg-ink/40 backdrop:backdrop-blur-sm">
        <div className="p-6">
          <h2 className="font-display text-3xl">{label}</h2>
          {state?.ok ? (
            <div className="mt-4 space-y-4">
              <Notice tone="ok">Thanks. A moderator will review it. Reports are confidential; the other person isn’t told who reported.</Notice>
              <button onClick={() => ref.current?.close()} className="btn-primary w-full">Done</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="mt-4 space-y-4">
              {state?.error && <Notice tone="error">{state.error}</Notice>}
              <fieldset className="space-y-1.5">
                {REASONS.map(([v, l], i) => (
                  <label key={v} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-paper">
                    <input type="radio" name="reason" value={v} defaultChecked={i === 0} className="accent-loop" />{l}
                  </label>
                ))}
              </fieldset>
              <textarea name="details" rows={3} maxLength={1000} placeholder="Anything that helps us review (optional)" className="field" />
              <div className="flex gap-2">
                <button type="button" onClick={() => ref.current?.close()} className="btn-ghost flex-1">Cancel</button>
                <button disabled={busy} className="btn-accent flex-1">{busy ? "Sending…" : "Send report"}</button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
