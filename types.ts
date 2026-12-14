export type Condition = "like_new" | "good" | "fair";
export type ListingStatus = "active" | "reserved" | "sold";
export type ModerationStatus = "approved" | "flagged" | "removed";
export type ContactPref = "chat" | "chat_then_call" | "chat_then_meetup";
export type Verification = "unverified" | "pending" | "verified";

export interface College {
  id: string; name: string; short_name: string; city: string; state: string;
  email_domains: string[]; is_active: boolean;
}
export interface Category { id: number; slug: string; name: string; sort_order: number }

export interface Profile {
  id: string; full_name: string | null; avatar_url: string | null; college_id: string | null;
  course: string | null; year_of_study: number | null; bio: string | null;
  verification_status: Verification; verified_at: string | null; is_suspended: boolean;
  onboarded: boolean; created_at: string;
}

export interface ListingCard {
  id: string; seller_id: string; title: string; price: number; original_price: number | null;
  condition: Condition; status: ListingStatus; moderation_status: ModerationStatus;
  author: string | null; subject: string | null; created_at: string; save_count: number; view_count: number;
  category_id: number; category_slug: string; category_name: string;
  college_id: string; college_short: string; college_name: string; college_city: string;
  seller_name: string | null; seller_verification: Verification; cover_path: string | null;
}

export interface Listing {
  id: string; seller_id: string; college_id: string; category_id: number; title: string;
  description: string; author: string | null; subject: string | null; original_price: number | null;
  price: number; condition: Condition; availability: string | null; contact_pref: ContactPref;
  status: ListingStatus; moderation_status: ModerationStatus; moderation_note: string | null;
  buyer_id: string | null; view_count: number; save_count: number; enquiry_count: number;
  sold_at: string | null; price_dropped_at: string | null; created_at: string; updated_at: string;
}

export interface ListingImage { id: string; listing_id: string; storage_path: string; position: number }

export interface Conversation {
  id: string; listing_id: string; buyer_id: string; seller_id: string; last_message_at: string;
  last_message_preview: string | null; buyer_last_read_at: string; seller_last_read_at: string; created_at: string;
}
export interface Message { id: number; conversation_id: string; sender_id: string; body: string; created_at: string }

export interface Notification {
  id: number; user_id: string; type: string; title: string; body: string | null; link: string | null;
  read_at: string | null; created_at: string;
}

export interface Review {
  id: string; listing_id: string; reviewer_id: string; reviewee_id: string; rating: number;
  comment: string | null; created_at: string;
}

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };
