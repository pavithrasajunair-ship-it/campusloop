"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Gallery({ urls, title, sold }: { urls: string[]; title: string; sold: boolean }) {
  const [i, setI] = useState(0);
  if (!urls.length) return <div className="grid aspect-[4/5] place-items-center rounded-card bg-line font-display text-6xl text-ink-mute">{title[0]}</div>;
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-line sm:aspect-[5/5]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urls[i]} alt={`${title} — photo ${i + 1} of ${urls.length}`} className={cn("h-full w-full object-cover", sold && "grayscale-[.6]")} />
        {sold && <span className="absolute left-4 top-4 rounded-full bg-paper px-4 py-1.5 text-sm font-bold uppercase tracking-wider">Sold</span>}
        {urls.length > 1 && (
          <>
            <button onClick={() => setI((i - 1 + urls.length) % urls.length)} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90">‹</button>
            <button onClick={() => setI((i + 1) % urls.length)} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-card/90">›</button>
            <span className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs text-paper">{i + 1}/{urls.length}</span>
          </>
        )}
      </div>
      {urls.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {urls.map((u, j) => (
            <button key={u} onClick={() => setI(j)} aria-label={`Show photo ${j + 1}`} className={cn("h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2", j === i ? "border-ink" : "border-transparent opacity-70")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
