import { ImageResponse } from "next/og";
import { BRAND, juaFont, Stamp } from "@/lib/brand";

export const contentType = "image/png";

// 탭 아이콘(48), 안드로이드 홈 화면(192·512)
export function generateImageMetadata() {
  return [48, 192, 512].map((n) => ({ id: String(n), size: { width: n, height: n }, contentType }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const s = Number(await id);
  return new ImageResponse(
    (
      <div style={{ width: s, height: s, background: BRAND.cream, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Stamp s={s} />
      </div>
    ),
    { width: s, height: s, fonts: await juaFont() },
  );
}
