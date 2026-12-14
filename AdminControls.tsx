"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { moderateListing, resolveReport, saveCollege, setSuspension } from "@/actions/admin";
import type { College } from "@/lib/types";
import { ActionForm } from "./ActionForm";

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    setErr(null); const r = await fn(); if (!r.ok) setErr(r.error ?? "Failed"); router.refresh();
  });
  return { pending, err, run };
}
const sm = "rounded-full border border-line bg-card px-3 h-8 text-xs font-medium hover:border-ink disabled:opacity-50";

export function ListingModeration({ id, status }: { id: string; status: string }) {
  const { pending, err, run } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status !== "approved" && <button disabled={pending} className={sm} onClick={() => run(() => moderateListing(id, "approved"))}>Restore</button>}
      {status !== "removed" && <button disabled={pending} className={`${sm} text-loop-deep`} onClick={() => {
        const note = prompt("Reason shown to the seller:", "This item isn’t allowed on CampusLoop.");
        if (note !== null) run(() => moderateListing(id, "removed", note));
      }}>Remove</button>}
      {err && <span className="text-xs text-loop-deep">{err}</span>}
    </div>
  );
}

export function ReportResolution({ id, listingId, userId }: { id: string; listingId: string | null; userId: string | null }) {
  const { pending, err, run } = useRun();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {listingId && <button disabled={pending} className={`${sm} text-loop-deep`} onClick={() => {
        const note = prompt("Reason shown to the seller:", "Removed after a community report.");
        if (note !== null) run(async () => { const a = await moderateListing(listingId, "removed", note); return a.ok ? resolveReport(id, "actioned", note) : a; });
      }}>Remove listing</button>}
      {userId && <button disabled={pending} className={`${sm} text-loop-deep`} onClick={() => {
        if (confirm("Suspend this user? Their listings are hidden and they can’t post or message.")) run(async () => { const a = await setSuspension(userId, true); return a.ok ? resolveReport(id, "actioned", "User suspended") : a; });
      }}>Suspend user</button>}
      <button disabled={pending} className={sm} onClick={() => run(() => resolveReport(id, "dismissed"))}>Dismiss</button>
      {err && <span className="text-xs text-loop-deep">{err}</span>}
    </div>
  );
}

export function SuspendToggle({ id, suspended }: { id: string; suspended: boolean }) {
  const { pending, err, run } = useRun();
  return (
    <>
      <button disabled={pending} className={`${sm} ${suspended ? "" : "text-loop-deep"}`}
        onClick={() => (suspended || confirm("Suspend this account?")) && run(() => setSuspension(id, !suspended))}>{suspended ? "Reinstate" : "Suspend"}</button>
      {err && <span className="ml-2 text-xs text-loop-deep">{err}</span>}
    </>
  );
}

export function CollegeForm({ college }: { college?: College }) {
  return (
    <ActionForm action={saveCollege} submitLabel={college ? "Save college" : "Add college"} successText="College saved." className="grid gap-3 sm:grid-cols-2">
      {college && <input type="hidden" name="id" value={college.id} />}
      <input name="name" defaultValue={college?.name} placeholder="Full name" className="field !h-10 text-sm sm:col-span-2" required />
      <input name="short_name" defaultValue={college?.short_name} placeholder="Short name" className="field !h-10 text-sm" required />
      <input name="city" defaultValue={college?.city} placeholder="City" className="field !h-10 text-sm" required />
      <input name="state" defaultValue={college?.state} placeholder="State" className="field !h-10 text-sm" required />
      <input name="email_domains" defaultValue={college?.email_domains.join(", ")} placeholder="Student email domains, comma-separated" className="field !h-10 text-sm" />
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" name="is_active" defaultChecked={college?.is_active ?? true} className="accent-loop" />Active (visible at signup)</label>
    </ActionForm>
  );
}
