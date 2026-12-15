import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 카카오톡 링크 미리보기 봇은 메타데이터를 <head>에서 바로 읽어야 한다
  htmlLimitedBots:
    /kakaotalk-scrap|Kakao|[\w-]-Google|Google-[\w-]|Slurp|DuckDuckBot|yandex|bitlybot|facebookexternalhit|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|Yeti|applebot|Bingbot/i,
  partialPrefetching: true,
  // 아이콘·미리보기 그림을 그릴 때 읽는 글꼴 파일을 서버에 같이 올린다
  outputFileTracingIncludes: { "/*": ["./assets/**"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
