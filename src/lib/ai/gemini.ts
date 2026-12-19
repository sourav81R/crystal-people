import "server-only";
import { GoogleGenAI } from "@google/genai";
import type { ZodType } from "zod";

export const AI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export function aiConfigured() {
  return !!process.env.GEMINI_API_KEY;
}

export type AiResult<T> = { ok: true; data: T } | { ok: false; reason: "invalid" | "unavailable" };

/**
 * One JSON-mode Gemini call with a hard timeout, a size cap and schema validation.
 * Anything unexpected becomes a typed failure; callers fall back to the manual flow.
 */
export async function generateJson<T>(prompt: string, schema: ZodType<T>, maxOutputTokens = 900): Promise<AiResult<T>> {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await ai.models.generateContent({
      model: AI_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.4,
        maxOutputTokens,
        abortSignal: AbortSignal.timeout(20_000),
      },
    });
    const text = response.text;
    if (!text || text.length > 8000) return { ok: false, reason: "invalid" };
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? { ok: true, data: parsed.data } : { ok: false, reason: "invalid" };
  } catch (error) {
    if (error instanceof SyntaxError) return { ok: false, reason: "invalid" };
    return { ok: false, reason: "unavailable" };
  }
}
