import { ImageResponse } from "next/og";
import { BRAND, juaFont, Stamp } from "@/lib/brand";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// 아이폰 '홈 화면에 추가' 아이콘. 모서리는 아이폰이 둥글게 깎는다.
export default async function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: 180, height: 180, background: BRAND.cream, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stamp s={180} />
      </div>
    ),
    { ...size, fonts: await juaFont() },
  );
}
