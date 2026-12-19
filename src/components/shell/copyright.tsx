import { cn } from "@/lib/utils";

/** One copyright line, shared by every page so the wording never drifts. */
export function Copyright({ className }: { className?: string }) {
  return (
    <footer className={cn("copyright", className)}>
      © {new Date().getFullYear()} Crystal People <span aria-hidden="true">·</span> Designed &amp; built by <strong>Sourav Chowdhury</strong>
    </footer>
  );
}
