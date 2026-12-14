"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchIcon, XIcon } from "./Icons";

const KEY = "campusloop:recent-searches";
function read(): string[] { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } }
function write(v: string[]) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } }

/** Stores the current query in recent searches (per device). */
export function RememberSearch({ q }: { q: string }) {
  useEffect(() => {
    if (!q) return;
    write([q, ...read().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 8));
  }, [q]);
  return null;
}

export function SearchBox({ defaultValue, hidden }: { defaultValue: string; hidden: Record<string, string> }) {
  const [recent, setRecent] = useState<string[]>([]);
  const [focus, setFocus] = useState(false);
  const [value, setValue] = useState(defaultValue);
  useEffect(() => setRecent(read()), []);
  const show = focus && !value && recent.length > 0;
  return (
    <form action="/search" role="search" className="relative" onFocus={() => setFocus(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFocus(false); }}>
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <SearchIcon className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-mute" />
      <input name="q" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Book title, author, subject, item…" aria-label="Search"
        autoComplete="off" className="h-14 w-full rounded-full border border-line bg-card pl-14 pr-28 text-[16px] placeholder:text-ink-mute focus:border-ink focus:outline-none" />
      <button className="btn-primary btn-sm absolute right-2 top-1/2 -translate-y-1/2">Search</button>
      {show && (
        <div className="absolute inset-x-0 top-16 z-30 rounded-card border border-line bg-card p-2 shadow-lift animate-rise">
          <div className="flex items-center justify-between px-3 py-1.5"><span className="eyebrow">Recent searches</span>
            <button type="button" onClick={() => { write([]); setRecent([]); }} className="text-xs text-ink-mute hover:text-ink">Clear</button></div>
          {recent.map((r) => (
            <div key={r} className="flex items-center rounded-lg hover:bg-paper">
              <Link href={`/search?q=${encodeURIComponent(r)}`} className="flex-1 px-3 py-2 text-sm">{r}</Link>
              <button type="button" aria-label={`Remove ${r}`} onClick={() => { const n = recent.filter((x) => x !== r); write(n); setRecent(n); }} className="p-2 text-ink-mute"><XIcon className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}

export function AutoSubmitSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
