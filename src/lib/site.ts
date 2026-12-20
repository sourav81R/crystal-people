/** Public facts about the site, shared by metadata, robots.txt, the sitemap and the manifest. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://crystal-people-rust.vercel.app").replace(/\/+$/, "");
export const SITE_NAME = "Crystal People";
export const SITE_TITLE = "Crystal People · Monthly performance check-ins for warehouse teams";
export const SITE_DESCRIPTION =
  "Fair, fast monthly performance check-ins for Crystal Group's cold-chain warehouse teams. Managers score output quality, attendance and teamwork in minutes, with an AI review copilot and feedback explained in English, Hindi and Bengali.";
export const SITE_AUTHOR = "Sourav Chowdhury";
