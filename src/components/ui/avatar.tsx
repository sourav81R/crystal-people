import { cn } from "@/lib/utils";

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** Stable hue per name so each person keeps the same colour everywhere. */
function hueFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return [199, 217, 238, 262, 173, 152, 28, 340, 190, 210][hash % 10];
}

export function Avatar({ name, src, size, className }: { name: string; src?: string | null; size?: "sm" | "lg" | "xl"; className?: string }) {
  return (
    <span className={cn("avatar", size, className)} style={{ ["--hue" as string]: hueFor(name) }} aria-hidden={!src}>
      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
      {src ? <img src={src} alt={`${name} profile photo`} /> : initials(name)}
    </span>
  );
}
