import { z } from "zod";

const trimmed = (min: number, max: number, label: string) =>
  z.string().trim().min(min, `${label} must be at least ${min} characters`).max(max, `${label} must be under ${max} characters`);
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().transform((v) => (v ? v : null));
const rupees = z.coerce.number({ invalid_type_error: "Enter a number" }).int("Use whole rupees").min(0).max(1_000_000, "That's above our ₹10,00,000 limit");

export const signUpSchema = z.object({
  fullName: trimmed(2, 60, "Name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});
export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const onboardingSchema = z.object({
  fullName: trimmed(2, 60, "Name"),
  collegeId: z.string().uuid("Pick your college"),
  course: optionalText(60),
  year: z.union([z.literal(""), z.coerce.number().int().min(1).max(7)]).optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  bio: optionalText(280),
  avatarPath: optionalText(300),
});

export const listingSchema = z.object({
  title: trimmed(4, 90, "Title"),
  description: trimmed(10, 2000, "Description"),
  categoryId: z.coerce.number().int().positive("Pick a category"),
  author: optionalText(120),
  subject: optionalText(120),
  originalPrice: z.union([z.literal(""), rupees]).optional().transform((v) => (v === "" || v === undefined ? null : v)),
  price: rupees,
  condition: z.enum(["like_new", "good", "fair"], { errorMap: () => ({ message: "Pick a condition" }) }),
  availability: optionalText(160),
  contactPref: z.enum(["chat", "chat_then_call", "chat_then_meetup"]),
  imagePaths: z.array(z.string().max(300)).min(1, "Add at least one photo").max(6, "Up to 6 photos"),
}).refine((d) => d.originalPrice === null || d.price <= d.originalPrice * 1.5, {
  message: "Selling price looks unusually high compared to the original price", path: ["price"],
});
export type ListingInput = z.infer<typeof listingSchema>;

export const messageSchema = z.object({
  conversationId: z.string().uuid(),
  body: trimmed(1, 2000, "Message"),
});

export const reportSchema = z.object({
  listingId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  reason: z.enum(["scam", "prohibited", "misleading", "duplicate", "harassment", "other"]),
  details: optionalText(1000),
}).refine((d) => d.listingId || d.userId, "Nothing to report");

export const reviewSchema = z.object({
  listingId: z.string().uuid(),
  revieweeId: z.string().uuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: optionalText(600),
});

export function firstError(e: z.ZodError) { return e.issues[0]?.message ?? "Invalid input"; }
