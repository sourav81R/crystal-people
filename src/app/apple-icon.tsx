import { ImageResponse } from "next/og";
import { MarkSvg } from "@/components/brand/mark-svg";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for iPhone and iPad. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#2563eb" }}>
        <MarkSvg size={112} />
      </div>
    ),
    size,
  );
}
