import type { MetadataRoute } from "next";

// 휴대폰 '홈 화면에 추가' 했을 때 앱처럼 보이게
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "언제됨",
    short_name: "언제됨",
    description: "친구들과 되는 날을 같이 칠하고, 투표로 약속 날짜를 정해요.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff6e5",
    theme_color: "#fff6e5",
    lang: "ko",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
