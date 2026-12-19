import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sameOrigin } from "@/lib/responses";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.redirect(new URL("/", request.url), 303);
  const supabase = await createClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
