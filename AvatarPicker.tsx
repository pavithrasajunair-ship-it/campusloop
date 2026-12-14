"use client";
import { useState } from "react";
import { uploadImage } from "@/lib/upload";
import { Avatar } from "./ui";
import { CameraIcon } from "./Icons";

export function AvatarPicker({ userId, name, initial }: { userId: string; name: string | null; initial: string | null }) {
  const [path, setPath] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} path={path} size={72} />
      <div>
        <label className="btn-ghost btn-sm cursor-pointer">
          <CameraIcon className="h-4 w-4" />{busy ? "Uploading…" : path ? "Change photo" : "Add photo"}
          <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            setBusy(true); setErr(null);
            try { setPath(await uploadImage(f, userId, "avatars")); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
          }} />
        </label>
        {path && <button type="button" onClick={() => setPath(null)} className="ml-2 text-sm text-ink-mute hover:text-ink">Remove</button>}
        <p className="hint">{err ?? "Optional. A real photo helps buyers trust you."}</p>
      </div>
      <input type="hidden" name="avatarPath" value={path ?? ""} />
    </div>
  );
}
