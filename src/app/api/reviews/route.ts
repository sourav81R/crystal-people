import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { monthToDate } from "@/lib/dates";
import { reviewSchema } from "@/lib/validation";
import { apiError, bodyTooLarge, sameOrigin } from "@/lib/responses";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);
  const url = new URL(request.url);
  let query = supabase.from("performance_reviews").select("*").order("review_month", { ascending: false });
  const employeeId = url.searchParams.get("employee_id");
  const month = url.searchParams.get("month");
  if (employeeId) query = query.eq("employee_id", employeeId);
  if (month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)) query = query.eq("review_month", monthToDate(month));
  const { data, error } = await query;
  if (error) return apiError("Could not load reviews.", 500);
  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError("Invalid request origin.", 403);
  if (bodyTooLarge(request,10_000)) return apiError("Request body is too large.",413);
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return apiError("Sign in required.", 401);
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "manager") return apiError("Manager access required.", 403);
  let payload: unknown;
  try { payload = await request.json(); } catch { return apiError("Invalid JSON body.", 400); }
  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) return apiError("Review details are invalid.", 400);
  const { employee_id, review_month, ...scores } = parsed.data;
  const { data, error } = await supabase.from("performance_reviews").insert({
    ...scores, employee_id, manager_id: user.id, review_month: monthToDate(review_month),
  }).select("*").single();
  if (error?.code === "23505") return apiError("A review already exists for this employee and month. Open it to edit.", 409);
  if (error) return apiError("Could not save review. Check the employee assignment and try again.", 400);
  return NextResponse.json({ data }, { status: 201, headers: { "Cache-Control": "private, no-store" } });
}
