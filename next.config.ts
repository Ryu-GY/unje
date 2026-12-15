import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 카카오톡 링크 미리보기 봇은 메타데이터를 <head>에서 바로 읽어야 한다
  htmlLimitedBots:
    /kakaotalk-scrap|Kakao|[\w-]-Google|Google-[\w-]|Slurp|DuckDuckBot|yandex|bitlybot|facebookexternalhit|Twitterbot|LinkedInBot|Slackbot|Discordbot|WhatsApp|Yeti|applebot|Bingbot/i,
  partialPrefetching: true,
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
