import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { apiError, bodyTooLarge, sameOrigin } from "@/lib/responses";

const MAX_BYTES = 2 * 1024 * 1024;

/** Accepted image types, checked by declared MIME type AND magic bytes. */
const IMAGE_TYPES = [
  { mime: "image/jpeg", ext: "jpg", valid: (b: Uint8Array) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", valid: (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    mime: "image/webp",
    ext: "webp",
    valid: (b: Uint8Array) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
  },
];

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Invalid request origin.", 403);
  if (bodyTooLarge(request, MAX_BYTES + 150_000)) return apiError("Image must be smaller than 2 MB.", 413);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get("avatar");
  if (!(file instanceof File)) return apiError("Choose an image file.", 400);
  if (file.size === 0 || file.size > MAX_BYTES) return apiError("Image must be smaller than 2 MB.", 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = IMAGE_TYPES.find((type) => type.mime === file.type && type.valid(bytes));
  if (!kind) return apiError("Use a valid JPEG, PNG or WebP image.", 400);

  const { data: current } = await supabase.from("profiles").select("avatar_path").eq("id", user.id).single();
  const path = `${user.id}/${randomUUID()}.${kind.ext}`;
  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(path, new Blob([bytes], { type: kind.mime }), { contentType: kind.mime, upsert: false });
  if (uploadError) return apiError("Could not upload the photo.", 400);

  const { error: updateError } = await supabase.from("profiles").update({ avatar_path: path }).eq("id", user.id);
  if (updateError) {
    await supabase.storage.from("avatars").remove([path]);
    return apiError("Could not save the photo to your profile.", 400);
  }
  if (current?.avatar_path?.startsWith(`${user.id}/`)) await supabase.storage.from("avatars").remove([current.avatar_path]);

  const { data: signed } = await supabase.storage.from("avatars").createSignedUrl(path, 300);
  return NextResponse.json({ data: { path, url: signed?.signedUrl ?? null } }, { headers: { "Cache-Control": "private, no-store" } });
}

/** Remove the signed-in person's photo: clear it from the profile, then delete the file. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return apiError("Invalid request origin.", 403);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);

  const { data: current } = await supabase.from("profiles").select("avatar_path").eq("id", user.id).single();
  if (!current?.avatar_path) return NextResponse.json({ data: { removed: false } }, { headers: { "Cache-Control": "private, no-store" } });

  const { error: updateError } = await supabase.from("profiles").update({ avatar_path: null }).eq("id", user.id);
  if (updateError) return apiError("Could not remove the photo.", 400);
  // The profile no longer points at the file, so a failed delete only leaves an unused file behind.
  if (current.avatar_path.startsWith(`${user.id}/`)) await supabase.storage.from("avatars").remove([current.avatar_path]);

  return NextResponse.json({ data: { removed: true } }, { headers: { "Cache-Control": "private, no-store" } });
}
