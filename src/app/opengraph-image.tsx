import { ImageResponse } from "next/og";
import { brand } from "@/config/brand";

/** Social sharing image: brand mark and name (no text that would need translation). */
export const alt = brand.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 40,
        background: "radial-gradient(circle at 15% 0%, #3a2f17 0%, #0e1116 60%)",
        color: "#f5f1ea",
        fontSize: 120,
        fontWeight: 800,
        letterSpacing: -3,
      }}
    >
      {/* The mark: three stepped stands forming a play button, on an amber tile. */}
      <div
        style={{
          width: 170,
          height: 170,
          borderRadius: 46,
          background: "#f2b84b",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 14,
        }}
      >
        {[80, 52, 22].map((height) => (
          <div key={height} style={{ width: 20, height, borderRadius: 6, background: "#171a21" }} />
        ))}
      </div>
      {brand.name}
    </div>,
    size,
  );
}
