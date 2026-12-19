/** Original faceted "ice crystal" mark for Crystal People. */
export function CrystalMark({ size = 20, light = false }: { size?: number; light?: boolean }) {
  const a = light ? "#0b1220" : "#e0f2fe";
  const b = light ? "#0284c7" : "#38bdf8";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2 20 7v10l-8 5-8-5V7l8-5Z" stroke={a} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 2v20M4 7l16 10M20 7 4 17" stroke={b} strokeWidth="1.1" strokeLinecap="round" opacity="0.9" />
      <circle cx="12" cy="12" r="2.2" fill={b} />
    </svg>
  );
}

export function BrandMark({ size = "md", light = false }: { size?: "sm" | "md"; light?: boolean }) {
  return (
    <span className={`mark${size === "sm" ? " sm" : ""}${light ? " light" : ""}`}>
      <CrystalMark size={size === "sm" ? 17 : 21} light={light} />
    </span>
  );
}
