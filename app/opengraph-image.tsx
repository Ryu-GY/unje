import { ImageResponse } from "next/og";
import { BRAND, juaFont, Stamp } from "@/lib/brand";

export const alt = "언제됨 · 친구들과 되는 날을 같이 칠하고, 투표로 약속 날짜를 정해요.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// 카카오톡 등에 링크를 보낼 때 나오는 미리보기 그림
export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: BRAND.cream,
          display: "flex",
          alignItems: "center",
          padding: "0 96px",
          gap: 64,
          fontFamily: "Jua",
        }}
      >
        <Stamp s={380} />
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 120, color: BRAND.ink, lineHeight: 1 }}>언제됨</div>
          <div style={{ fontSize: 46, color: BRAND.muted, lineHeight: 1.35, display: "flex", flexDirection: "column" }}>
            <span>친구들과 되는 날을 같이 칠하고,</span>
            <span>투표로 약속 날짜를 정해요.</span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await juaFont() },
  );
}
