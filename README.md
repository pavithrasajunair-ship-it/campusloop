# CampusLoop

A student-only second-hand marketplace where you can buy, sell and swap textbooks, calculators, lab gear, cycles and hostel essentials within your college and nearby campuses.

**Stack:** Next.js 15 (App Router, Server Actions) · TypeScript · Tailwind CSS · Supabase (Auth, Postgres, Row-Level Security, Storage, Realtime) · Zod

---

## 1. Set up (about 10 minutes)

1. **Create a Supabase project** at supabase.com (free tier is fine).
2. **Run the database migration.** In Supabase → SQL Editor, paste and run `supabase/migrations/0001_campusloop_schema.sql`, then `supabase/seed.sql`.
   (Or with the Supabase CLI: `supabase link` then `supabase db push`, and run the seed file.)
3. **Configure Auth** (Supabase → Authentication):
   - Email provider: enabled, **Confirm email: ON**. Student verification depends on a confirmed email.
   - URL configuration: Site URL = `http://localhost:3000` (and later your real domain). Add `http://localhost:3000/auth/callback` to Redirect URLs.
4. **Environment variables.** Copy `.env.example` to `.env.local` and fill in the Project URL and the **anon** key from Settings → API.
   The service-role key is not used anywhere and must never be added to this app.
5. **Run it.**
   ```bash
   npm install
   npm run dev          # http://localhost:3000
   ```
6. **Make yourself an admin** (after signing up), in the SQL editor:
   ```sql
   insert into admin_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'you@yourcollege.ac.in';
   ```
7. **Before launch:** check every college's `email_domains` in Admin → Colleges. A domain listed there verifies *everyone* who confirms an address on it. Leave it empty if you aren't sure.

Deploying: push to GitHub, import into Vercel, add the same three env vars, and set `NEXT_PUBLIC_SITE_URL` to your domain (also add it to Supabase redirect URLs).

---

## 2. What's built

| Phase | Feature | Status |
|---|---|---|
| 1 | Email/password sign-up, login, logout, password reset, email confirmation | ✅ |
| 1 | College onboarding (searchable), profile photo, course, year, bio | ✅ |
| 1 | Honest verification: badge only when a **confirmed** email matches the college's student domain | ✅ (DB-enforced) |
| 1 | Listings: up to 6 photos (client-side resize to WebP, EXIF/location stripped), price, original price, condition, availability, contact preference, author/subject for books | ✅ |
| 1 | Edit, delete, mark reserved, mark sold (optionally to a buyer who chatted with you) | ✅ |
| 1 | Home feed: greeting, campus / nearby / all selector, editorial promo, recently listed (masonry), trending, recommended, affordable, textbooks, electronics, hostel, nearby campuses | ✅ |
| 1 | Search: full-text + partial match over title, author, subject, category and college; filters (category, college, condition, price, hide sold); sorts; pagination; recent searches; empty states | ✅ |
| 1 | Product page: gallery, seller card with rating, condition, college, date, save, contact, report | ✅ |
| 2 | Real-time chat with product reference, unread indicators, timestamps, quick replies, block and report | ✅ |
| 2 | Wishlist, notifications (messages, price drops, saved-item status changes, new listings in followed categories) with preferences | ✅ |
| 2 | Public profiles | ✅ |
| 3 | Reviews, **only** between the seller and the buyer recorded on a sold listing; no self-reviews | ✅ (RLS-enforced) |
| 3 | Reports (listing/user), auto-hide after 3 distinct reporters, admin moderation | ✅ |
| 3 | Admin: platform analytics, reports queue, listing moderation, user suspension, college management | ✅ (DB-enforced) |
| 3 | Seller dashboard: views, saves, enquiries, self-reported sales, reviews | ✅ |
| 4 | Payments, push/email notifications, image moderation, monetisation | Not started (see below) |

---

## 3. Security model

Every query runs as the signed-in user with the anon key, so **Postgres row-level security is the real gatekeeper**, not the UI.

- **Listings:** only active, onboarded, non-suspended members can insert. The college is forced to the seller's own college by a trigger. Sellers can't change moderation status, counters or ownership, and can't edit a listing a moderator removed. Duplicate live titles per seller are blocked by a unique index, and there's a 15-listings/24h rate limit.
- **Profiles:** column-level grants mean users can't set `verification_status` or `is_suspended` on themselves.
- **Chat:** only the two participants can read a conversation. Conversations are created only via `start_conversation()`. Sending is blocked if either side blocked the other or the sender is suspended. No phone or email is stored on profiles or shown anywhere.
- **Reviews:** insert is allowed only if the listing is sold and the reviewer and reviewee are exactly its seller and recorded buyer.
- **Admin:** every admin action is a `SECURITY DEFINER` function that re-checks `is_admin()`. Admin roles can only be granted from the SQL editor.
- **Storage:** uploads only into your own `<user-id>/` folder, images only, 5 MB cap (2 MB for avatars).

These rules were tested against a real Postgres 16 instance: self-verification, editing someone else's listing, fake buyer, self-review, stranger review, reading other people's chats, non-admin moderation, and messaging while suspended were all rejected. Notifications fired correctly.

**Payments:** CampusLoop doesn't process or protect payments, and the UI says so wherever it matters. Sales counts are labelled "self-reported".

---

## 4. Project layout

```
supabase/migrations/0001_campusloop_schema.sql   tables, enums, indexes, triggers, RPCs, RLS, storage
supabase/seed.sql                                 categories + starter colleges (no fake users/listings)
src/middleware.ts                                 session refresh + route protection
src/actions/                                      server actions (auth, listings, social, admin)
src/lib/                                          supabase clients, auth guards, queries, validation (zod), types
src/components/                                   UI (cards, forms, chat, dialogs, admin controls)
src/app/                                          routes: / search listings messages saved notifications dashboard profile settings safety admin
```

## 5. Phase 4 next steps

- **Payments:** add a `transactions` table (listing_id, buyer_id, seller_id, amount, provider, provider_ref, status) and integrate Razorpay with webhooks verified server-side. The schema already records buyer/seller per sale.
- **Email/push:** a Supabase Edge Function triggered from `notifications` inserts (Resend / web push).
- **Image safety:** run uploaded photos through a moderation API before they're public.
- **Analytics:** listing views per day (`listing_views` already stores per-day rows), funnel from view → enquiry → sold.
- **Monetisation ideas:** optional "boost" listings, campus-society partnerships, verified-seller perks. Keep core buying and selling free.
