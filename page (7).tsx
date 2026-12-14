import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/queries";
import { saveNotificationSettings, updateProfile } from "@/actions/social";
import { signOut } from "@/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { AvatarPicker } from "@/components/AvatarPicker";
import { BlockButton } from "@/components/BlockButton";
import { Avatar, VerifiedBadge } from "@/components/ui";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const viewer = await requireMember();
  const supabase = await createClient();
  const p = viewer.profile;
  const [{ data: s }, categories, { data: blocked }] = await Promise.all([
    supabase.from("user_settings").select("*").eq("user_id", p.id).single(),
    getCategories(),
    supabase.from("blocks").select("blocked:profiles!blocks_blocked_id_fkey(id, full_name, avatar_url)").eq("blocker_id", p.id),
  ]);
  const followed = new Set<number>(s?.followed_category_ids ?? []);
  const blockedUsers = ((blocked ?? []) as unknown as { blocked: { id: string; full_name: string | null; avatar_url: string | null } }[]).map((b) => b.blocked);
  const box = "panel p-5 sm:p-7";
  const toggle = (name: string, label: string, hint: string, on: boolean) => (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-3">
      <span><span className="block text-sm font-medium">{label}</span><span className="text-xs text-ink-mute">{hint}</span></span>
      <input type="checkbox" name={name} defaultChecked={on} className="mt-1 h-5 w-5 accent-loop" />
    </label>
  );

  return (
    <div className="wrap max-w-2xl space-y-6 py-8">
      <h1 className="font-display text-[44px] leading-none">Settings</h1>

      <section className={box}>
        <h2 className="mb-4 font-display text-2xl">Profile</h2>
        <ActionForm action={updateProfile} successText="Profile updated.">
          <AvatarPicker userId={p.id} name={p.full_name} initial={p.avatar_url} />
          <div><label className="label" htmlFor="fullName">Name</label><input id="fullName" name="fullName" defaultValue={p.full_name ?? ""} className="field" required /></div>
          <div className="grid grid-cols-[1fr_110px] gap-3">
            <div><label className="label" htmlFor="course">Course</label><input id="course" name="course" defaultValue={p.course ?? ""} className="field" /></div>
            <div><label className="label" htmlFor="year">Year</label>
              <select id="year" name="year" defaultValue={p.year_of_study ?? ""} className="field"><option value="">—</option>{[1, 2, 3, 4, 5].map((y) => <option key={y}>{y}</option>)}</select></div>
          </div>
          <div><label className="label" htmlFor="bio">Bio</label><textarea id="bio" name="bio" rows={2} maxLength={280} defaultValue={p.bio ?? ""} className="field" /></div>
        </ActionForm>
      </section>

      <section className={box}>
        <h2 className="mb-1 font-display text-2xl">College & verification</h2>
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">{viewer.college.name} · {viewer.college.city} <VerifiedBadge status={p.verification_status} /></p>
        <p className="mt-2 text-xs text-ink-mute">Signed in as {viewer.email}. The verified badge appears only when a confirmed account email matches your college’s student domain. To move to another college, contact support so your listings move with you.</p>
      </section>

      <section id="notifications" className={box}>
        <h2 className="mb-2 font-display text-2xl">Notifications</h2>
        <ActionForm action={saveNotificationSettings} successText="Preferences saved.">
          <div className="divide-y divide-line">
            {toggle("notify_messages", "Messages", "When someone messages you", s?.notify_messages ?? true)}
            {toggle("notify_saved_updates", "Saved item updates", "When a saved item is reserved, sold or back", s?.notify_saved_updates ?? true)}
            {toggle("notify_price_drops", "Price drops", "When a saved item gets cheaper", s?.notify_price_drops ?? true)}
            {toggle("notify_new_listings", "New listings", "New items at your college in the categories below", s?.notify_new_listings ?? false)}
          </div>
          <fieldset>
            <legend className="label">Categories you follow</legend>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <label key={c.id} className="chip cursor-pointer has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-paper">
                  <input type="checkbox" name="followed" value={c.id} defaultChecked={followed.has(c.id)} className="sr-only" />{c.name}
                </label>
              ))}
            </div>
            <p className="hint">Also used for your “Recommended for you” section.</p>
          </fieldset>
        </ActionForm>
      </section>

      <section className={box}>
        <h2 className="mb-4 font-display text-2xl">Blocked users</h2>
        {blockedUsers.length ? (
          <ul className="divide-y divide-line">
            {blockedUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-3"><Avatar name={u.full_name} path={u.avatar_url} size={32} /><span className="flex-1 text-sm">{u.full_name}</span><BlockButton userId={u.id} blocked className="btn-ghost btn-sm" /></li>
            ))}
          </ul>
        ) : <p className="text-sm text-ink-soft">You haven’t blocked anyone.</p>}
      </section>

      <form action={signOut}><button className="btn-ghost w-full text-loop-deep">Log out</button></form>
    </div>
  );
}
