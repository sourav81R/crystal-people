import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reviewUpdateSchema } from "@/lib/validation";
import { apiError, bodyTooLarge, sameOrigin } from "@/lib/responses";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);
  const { id } = await params;
  const { data, error } = await supabase.from("performance_reviews").select("*").eq("id", id).maybeSingle();
  if (error) return apiError("Could not load review.", 500);
  if (!data) return apiError("Review not found.", 404);
  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(request)) return apiError("Invalid request origin.", 403);
  if (bodyTooLarge(request,10_000)) return apiError("Request body is too large.",413);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "manager") return apiError("Manager access required.", 403);
  let body: unknown;
  try { body = await request.json(); } catch { return apiError("Invalid JSON body.", 400); }
  const parsed = reviewUpdateSchema.safeParse(body);
  if (!parsed.success) return apiError("Review details are invalid.", 400);
  const { expected_revision, ...changes } = parsed.data;
  const { id } = await params;
  let query = supabase.from("performance_reviews").update(changes).eq("id", id).eq("manager_id", user.id);
  if (expected_revision) query = query.eq("revision", expected_revision);
  const { data, error } = await query.select("*").maybeSingle();
  if (error) return apiError("Could not update review.", 400);
  if (!data) return apiError("Review not found or changed since it was opened.", 409);
  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
