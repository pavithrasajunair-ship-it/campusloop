"use client";
import { useActionState, useMemo, useState } from "react";
import { completeOnboarding, type FormState } from "@/actions/auth";
import type { College, Profile } from "@/lib/types";
import { SubmitButton } from "./SubmitButton";
import { AvatarPicker } from "./AvatarPicker";
import { Notice } from "./ui";
import { cn } from "@/lib/utils";

export function OnboardingForm({ colleges, profile, email, next }: { colleges: College[]; profile: Profile; email: string; next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(completeOnboarding, undefined);
  const [query, setQuery] = useState("");
  const [collegeId, setCollegeId] = useState(profile.college_id ?? "");
  const [name, setName] = useState(profile.full_name ?? "");
  const domain = email.split("@")[1]?.toLowerCase() ?? "";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? colleges.filter((c) => `${c.name} ${c.short_name} ${c.city}`.toLowerCase().includes(q)) : colleges;
  }, [colleges, query]);
  const selected = colleges.find((c) => c.id === collegeId);
  const domainMatch = selected?.email_domains.some((d) => domain === d || domain.endsWith("." + d));

  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="next" value={next ?? "/"} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}

      <fieldset>
        <legend className="label text-base">1 · Your college</legend>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or city" className="field" aria-label="Search colleges" />
        <div className="mt-2 max-h-64 space-y-1 overflow-y-auto rounded-xl border border-line bg-card p-1.5" role="radiogroup">
          {filtered.map((c) => (
            <label key={c.id} className={cn("flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition",
              collegeId === c.id ? "bg-ink text-paper" : "hover:bg-paper")}>
              <span><span className="font-medium">{c.name}</span><span className={cn("block text-xs", collegeId === c.id ? "text-paper/60" : "text-ink-mute")}>{c.city}, {c.state}</span></span>
              <input type="radio" name="collegeId" value={c.id} checked={collegeId === c.id} onChange={() => setCollegeId(c.id)} className="sr-only" />
            </label>
          ))}
          {!filtered.length && <p className="px-3 py-4 text-sm text-ink-mute">No match. Your college isn’t on CampusLoop yet. Ask your campus admin to request it.</p>}
        </div>
        {selected && (
          <div className="mt-3">
            {domainMatch
              ? <Notice tone="ok">Your email matches {selected.short_name}. Once it’s confirmed, you’ll get a <strong>Verified student</strong> badge.</Notice>
              : selected.email_domains.length
                ? <Notice>To get verified at {selected.short_name}, sign up with your college email (@{selected.email_domains[0]}). You can still use CampusLoop without the badge.</Notice>
                : <Notice>Student-email verification isn’t available for {selected.short_name} yet, so your profile will show as unverified.</Notice>}
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="label text-base">2 · About you</legend>
        <AvatarPicker userId={profile.id} name={name} initial={profile.avatar_url} />
        <div><label className="label" htmlFor="fullName">Name shown to other students</label>
          <input id="fullName" name="fullName" value={name} onChange={(e) => setName(e.target.value)} required className="field" /></div>
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <div><label className="label" htmlFor="course">Course <span className="font-normal text-ink-mute">(optional)</span></label>
            <input id="course" name="course" defaultValue={profile.course ?? ""} placeholder="B.Tech CSE" className="field" /></div>
          <div><label className="label" htmlFor="year">Year</label>
            <select id="year" name="year" defaultValue={profile.year_of_study ?? ""} className="field">
              <option value="">—</option>{[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y}</option>)}
            </select></div>
        </div>
        <div><label className="label" htmlFor="bio">Short bio <span className="font-normal text-ink-mute">(optional)</span></label>
          <textarea id="bio" name="bio" rows={2} maxLength={280} defaultValue={profile.bio ?? ""} placeholder="Hostel B · usually around the library after 4" className="field" /></div>
      </fieldset>

      <SubmitButton pendingText="Saving…">Enter CampusLoop</SubmitButton>
    </form>
  );
}
