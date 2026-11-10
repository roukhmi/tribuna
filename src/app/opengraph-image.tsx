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
        background: "radial-gradient(circle at 50% 45%, #3a2f17 0%, #0e1116 62%)",
        color: "#f5f1ea",
        fontSize: 120,
        fontWeight: 700,
        letterSpacing: -2,
      }}
    >
      <div
        style={{
          width: 170,
          height: 170,
          borderRadius: 999,
          background: "#f2b84b",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 0,
            height: 0,
            marginLeft: 14,
            borderTop: "38px solid transparent",
            borderBottom: "38px solid transparent",
            borderLeft: "62px solid #17181c",
          }}
        />
      </div>
      {brand.name}
    </div>,
    size,
  );
}
