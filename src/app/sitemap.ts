import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Only public, indexable pages belong here; everything else needs a sign-in. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/login`, lastModified: new Date(), changeFrequency: "monthly", priority: 1 }];
}
