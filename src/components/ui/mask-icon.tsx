/** The row icons available as single-element mask icons (see `.mi` in globals.css). */
export type MaskIconName = "circle-check" | "clock" | "square-pen" | "arrow-up-right" | "trash" | "lock" | "user-minus" | "rotate-ccw";

/**
 * A decorative icon drawn with one <span> instead of an <svg> with several children.
 * Used where the same icon repeats on every row of a long list.
 */
export function MaskIcon({ name, size = 16 }: { name: MaskIconName; size?: number }) {
  return <span className={`mi mi-${name}`} style={{ fontSize: size }} aria-hidden="true" />;
}
