import type { Condition, ContactPref, ListingStatus } from "./types";

export function cn(...c: (string | false | null | undefined)[]) { return c.filter(Boolean).join(" "); }

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const formatPrice = (n: number) => (n === 0 ? "Free" : inr.format(n));

export function timeAgo(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [[31536000, "y"], [2592000, "mo"], [604800, "w"], [86400, "d"], [3600, "h"], [60, "m"]];
  for (const [secs, label] of units) if (s >= secs) return `${Math.floor(s / secs)}${label} ago`;
  return "just now";
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
export function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export const CONDITION_LABEL: Record<Condition, string> = { like_new: "Like new", good: "Good", fair: "Fair" };
export const CONDITION_HINT: Record<Condition, string> = {
  like_new: "Barely used, no visible wear",
  good: "Normal signs of use, fully working",
  fair: "Visible wear or minor issues (describe them)",
};
export const STATUS_LABEL: Record<ListingStatus, string> = { active: "Available", reserved: "Reserved", sold: "Sold" };
export const CONTACT_LABEL: Record<ContactPref, string> = {
  chat: "In-app chat only",
  chat_then_call: "Chat first, share number later",
  chat_then_meetup: "Chat, then meet on campus",
};

export function publicImageUrl(path: string | null | undefined, bucket = "listing-images") {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

export function initials(name: string | null | undefined) {
  if (!name) return "?";
  return name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

/** Escape characters with special meaning in PostgREST filter strings / ilike patterns. */
export function sanitizeQuery(q: string) {
  return q.replace(/[%_\\(),.*:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}
