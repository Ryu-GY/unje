// 앱 아이콘·미리보기 그림에 쓰는 '됨' 도장 (next/og 로 그림 파일을 만든다)
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const BRAND = { cream: "#fff6e5", ink: "#3b2a1a", stamp: "#e8603c", muted: "#7a5c44" };

/** 필요한 글자만 담은 주아 글꼴 (assets/jua-subset.ttf).
 *  담긴 글자: 됨언제친구들과되는날을같이칠하고투표로약속날짜를정해요,.  그림에 새 글자를 쓰면 글꼴도 다시 받아야 한다. */
export async function juaFont() {
  const data = await readFile(join(process.cwd(), "assets/jua-subset.ttf"));
  return [{ name: "Jua", data, style: "normal" as const, weight: 400 as const }];
}

/** 크기 s(px) 안에 꽉 차게 그린 도장. 바탕은 감싸는 쪽에서 칠한다. */
export function Stamp({ s }: { s: number }) {
  const outer = s * 0.64;
  return (
    <div
      style={{
        width: outer,
        height: outer,
        borderRadius: "50%",
        border: `${Math.max(2, s * 0.058)}px solid ${BRAND.stamp}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        transform: "rotate(-12deg)",
      }}
    >
      <div
        style={{
          width: outer * 0.78,
          height: outer * 0.78,
          borderRadius: "50%",
          border: `${Math.max(1, s * 0.021)}px solid ${BRAND.stamp}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: BRAND.stamp,
          fontFamily: "Jua",
          fontSize: s * 0.35,
          lineHeight: 1,
          paddingTop: s * 0.02,
        }}
      >
        됨
      </div>
    </div>
  );
}
