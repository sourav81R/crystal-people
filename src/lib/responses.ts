import { NextResponse } from "next/server";

export function apiError(error: string, status: number) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "private, no-store" } });
}

/**
 * CSRF guard for state-changing requests: the browser's Origin must match the
 * host the request was actually sent to (so any port or deployment URL works),
 * or the configured NEXT_PUBLIC_APP_URL. Requests without an Origin are refused.
 */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host && originUrl.host === host.split(",")[0].trim()) return true;

  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (!configured) return false;
  try {
    return originUrl.origin === new URL(configured).origin;
  } catch {
    return false;
  }
}

export function bodyTooLarge(request: Request, maxBytes: number) {
  const contentLength = request.headers.get("content-length");
  return contentLength !== null && Number.isFinite(Number(contentLength)) && Number(contentLength) > maxBytes;
}
