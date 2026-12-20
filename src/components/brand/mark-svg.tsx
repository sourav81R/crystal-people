/** The Crystal People mark as plain SVG, for generated images (share card, home-screen icon). */
export function MarkSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path d="M12 2 20 7v10l-8 5-8-5V7l8-5Z" stroke="#ffffff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M12 2v20M4 7l16 10M20 7 4 17" stroke="#dbeafe" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="12" cy="12" r="2.2" fill="#dbeafe" />
    </svg>
  );
}
