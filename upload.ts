"use client";
import { createClient } from "@/lib/supabase/client";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const MAX_INPUT = 15 * 1024 * 1024;

/** Resize + re-encode to WebP in the browser (strips EXIF/location data, keeps uploads small). */
async function compress(file: File, maxSide: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error("That file couldn't be read as an image."); });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.82));
  if (!blob) throw new Error("Couldn't process that image.");
  return blob;
}

export async function uploadImage(file: File, userId: string, bucket: "listing-images" | "avatars"): Promise<string> {
  if (!ALLOWED.includes(file.type) && file.type !== "") throw new Error("Use a JPG, PNG or WebP photo.");
  if (file.size > MAX_INPUT) throw new Error("That photo is over 15 MB.");
  const blob = await compress(file, bucket === "avatars" ? 512 : 1600);
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const { error } = await createClient().storage.from(bucket).upload(path, blob, { contentType: "image/webp", upsert: false });
  if (error) throw new Error("Upload failed. Check your connection and try again.");
  return path;
}

export async function removeImages(paths: string[], bucket: "listing-images" | "avatars") {
  if (paths.length) await createClient().storage.from(bucket).remove(paths);
}
