/**
 * Languages the feedback explainer offers. Kept apart from the zod schemas in validation.ts so
 * client components can import it without pulling zod into the browser bundle.
 */
export const LANGUAGES = { en: "English", hi: "हिंदी", bn: "বাংলা" } as const;
export type Language = keyof typeof LANGUAGES;
