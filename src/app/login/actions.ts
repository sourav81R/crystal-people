"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type DemoState = { error: string } | null;

/**
 * One-click evaluator access to the fictional demo accounts.
 * Passwords live in server-only env vars and never reach the browser.
 * Disabled unless DEMO_MODE=true.
 */
export async function demoSignIn(_state: DemoState, formData: FormData): Promise<DemoState> {
  if (process.env.DEMO_MODE !== "true") return { error: "Demo access is turned off for this deployment." };
  const role = formData.get("role");
  const account =
    role === "manager"
      ? { email: "manager@crystal.example", password: process.env.DEMO_MANAGER_PASSWORD }
      : role === "employee"
        ? { email: "employee02@crystal.example", password: process.env.DEMO_EMPLOYEE_PASSWORD }
        : null;
  if (!account?.password) return { error: "Demo access is not configured." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
  if (error) return { error: "Demo sign-in failed. Has the demo data been seeded?" };
  redirect(role === "manager" ? "/manager" : "/employee");
}
