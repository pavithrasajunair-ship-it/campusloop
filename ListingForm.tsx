"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { saveListing } from "@/actions/listings";
import { removeImages, uploadImage } from "@/lib/upload";
import type { Category, Condition, ContactPref, Listing } from "@/lib/types";
import { CONDITION_HINT, CONDITION_LABEL, CONTACT_LABEL, cn, publicImageUrl } from "@/lib/utils";
import { CameraIcon, XIcon } from "./Icons";
import { Notice } from "./ui";

type Photo = { path: string; existing: boolean };

export function ListingForm({ userId, categories, listing, images = [] }: {
  userId: string; categories: Category[]; listing?: Listing; images?: string[];
}) {
  const router = useRouter();
  const [photos, setPhotos] = useState<Photo[]>(images.map((path) => ({ path, existing: true })));
  const [uploading, setUploading] = useState(0);
  const [categoryId, setCategoryId] = useState<number | "">(listing?.category_id ?? "");
  const [condition, setCondition] = useState<Condition | "">(listing?.condition ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const submitted = useRef(false);
  const isBook = categories.find((c) => c.id === categoryId)?.slug === "textbooks";

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const room = 6 - photos.length - uploading;
    const list = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > room) setError("You can add up to 6 photos.");
    setUploading((n) => n + list.length);
    await Promise.all(list.map(async (f) => {
      try {
        const path = await uploadImage(f, userId, "listing-images");
        setPhotos((p) => [...p, { path, existing: false }]);
      } catch (e) { setError((e as Error).message); }
      finally { setUploading((n) => n - 1); }
    }));
  }

  function removePhoto(i: number) {
    const p = photos[i];
    setPhotos((ps) => ps.filter((_, j) => j !== i));
    if (!p.existing) removeImages([p.path], "listing-images"); // existing ones are cleaned up server-side on save
  }
  const makeCover = (i: number) => setPhotos((ps) => [ps[i], ...ps.filter((_, j) => j !== i)]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitted.current || saving) return; // guard against double submit
    setError(null);
    const f = new FormData(e.currentTarget);
    const input = {
      title: f.get("title"), description: f.get("description"), categoryId: f.get("categoryId"),
      author: isBook ? f.get("author") ?? "" : "", subject: f.get("subject") ?? "",
      originalPrice: f.get("originalPrice") ?? "", price: f.get("price"), condition: f.get("condition") ?? "",
      availability: f.get("availability") ?? "", contactPref: f.get("contactPref"),
      imagePaths: photos.map((p) => p.path),
    };
    setSaving(true); submitted.current = true;
    const res = await saveListing(input, listing?.id);
    if (!res.ok) { setError(res.error); setSaving(false); submitted.current = false; window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    router.push(`/listings/${res.data!.id}?posted=${listing ? "updated" : "new"}`);
    router.refresh();
  }

  const section = "space-y-4 border-t border-line pt-8";
  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      {error && <Notice tone="error">{error}</Notice>}

      <section>
        <p className="label text-base">Photos <span className="font-normal text-ink-mute">· {photos.length}/6 · first one is the cover</span></p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div key={p.path} className="group relative aspect-square overflow-hidden rounded-xl bg-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={publicImageUrl(p.path)!} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 ? <span className="absolute bottom-1.5 left-1.5 rounded-full bg-ink px-2 py-0.5 text-[11px] font-medium text-paper">Cover</span>
                : <button type="button" onClick={() => makeCover(i)} className="absolute bottom-1.5 left-1.5 rounded-full bg-card/90 px-2 py-0.5 text-[11px] font-medium">Make cover</button>}
              <button type="button" onClick={() => removePhoto(i)} aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-card/90"><XIcon className="h-4 w-4" /></button>
            </div>
          ))}
          {Array.from({ length: uploading }).map((_, i) => <div key={`u${i}`} className="skeleton aspect-square rounded-xl" />)}
          {photos.length + uploading < 6 && (
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-sm text-ink-soft transition hover:border-ink">
              <CameraIcon className="h-6 w-6" />Add photos
              <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
            </label>
          )}
        </div>
        <p className="hint">Natural light, plain background, and show any scratches honestly. Location data is stripped automatically.</p>
      </section>

      <section className={section}>
        <div><label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" defaultValue={listing?.title} maxLength={90} required placeholder="e.g. Casio fx-991EX ClassWiz" className="field" /></div>
        <div><label className="label" htmlFor="categoryId">Category</label>
          <select id="categoryId" name="categoryId" value={categoryId} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : "")} required className="field">
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        {isBook && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="author">Author</label><input id="author" name="author" defaultValue={listing?.author ?? ""} placeholder="e.g. B.S. Grewal" className="field" /></div>
            <div><label className="label" htmlFor="subject">Subject</label><input id="subject" name="subject" defaultValue={listing?.subject ?? ""} placeholder="e.g. Engineering Mathematics" className="field" /></div>
          </div>
        )}
        {!isBook && <div><label className="label" htmlFor="subject">Subject / course it’s for <span className="font-normal text-ink-mute">(optional)</span></label>
          <input id="subject" name="subject" defaultValue={listing?.subject ?? ""} placeholder="e.g. Chemistry lab, Engineering Drawing" className="field" /></div>}
        <div><label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={5} maxLength={2000} defaultValue={listing?.description} required className="field"
            placeholder="What is it, how long you used it, what’s included, any defects." /></div>
      </section>

      <section className={section}>
        <p className="label text-base">Condition</p>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
          {(Object.keys(CONDITION_LABEL) as Condition[]).map((c) => (
            <label key={c} className={cn("cursor-pointer rounded-xl border p-3.5 transition", condition === c ? "border-ink bg-ink text-paper" : "border-line bg-card hover:border-ink/40")}>
              <input type="radio" name="condition" value={c} checked={condition === c} onChange={() => setCondition(c)} className="sr-only" />
              <span className="block font-medium">{CONDITION_LABEL[c]}</span>
              <span className={cn("text-xs", condition === c ? "text-paper/70" : "text-ink-mute")}>{CONDITION_HINT[c]}</span>
            </label>
          ))}
        </div>
      </section>

      <section className={section}>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="label" htmlFor="price">Your price (₹)</label>
            <input id="price" name="price" type="number" inputMode="numeric" min={0} max={1000000} defaultValue={listing?.price} required className="field" placeholder="0 = free" /></div>
          <div><label className="label" htmlFor="originalPrice">Paid originally <span className="font-normal text-ink-mute">(optional)</span></label>
            <input id="originalPrice" name="originalPrice" type="number" inputMode="numeric" min={0} defaultValue={listing?.original_price ?? ""} className="field" /></div>
        </div>
        <div><label className="label" htmlFor="availability">When & where you can hand over <span className="font-normal text-ink-mute">(optional)</span></label>
          <input id="availability" name="availability" defaultValue={listing?.availability ?? ""} maxLength={160} placeholder="Weekdays after 4pm, near central library" className="field" /></div>
        <div><label className="label" htmlFor="contactPref">Preferred contact</label>
          <select id="contactPref" name="contactPref" defaultValue={listing?.contact_pref ?? "chat"} className="field">
            {(Object.keys(CONTACT_LABEL) as ContactPref[]).map((k) => <option key={k} value={k}>{CONTACT_LABEL[k]}</option>)}
          </select>
          <p className="hint">Buyers always reach you through CampusLoop chat first. Your number is never shown.</p></div>
      </section>

      <div className="sticky bottom-20 z-10 flex gap-3 rounded-full border border-line bg-paper/90 p-1.5 backdrop-blur md:bottom-4">
        <button type="button" onClick={() => router.back()} className="btn flex-1 hover:bg-card">Cancel</button>
        <button type="submit" disabled={saving || uploading > 0} className="btn-accent flex-[2]">
          {saving ? "Publishing…" : uploading ? "Uploading photos…" : listing ? "Save changes" : "Publish listing"}
        </button>
      </div>
    </form>
  );
}
