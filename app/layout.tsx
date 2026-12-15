import type { Metadata, Viewport } from "next";
import { Gothic_A1, Jua } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

// 한글 글자는 구글 폰트가 필요한 부분만 나눠 받아요. 미리 받을 서브셋은 latin만.
const jua = Jua({ weight: "400", subsets: ["latin"], variable: "--font-jua", display: "swap" });
const gothic = Gothic_A1({
  weight: ["400", "600", "800"],
  subsets: ["latin"],
  variable: "--font-gothic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://unjedoem.vercel.app"),
  title: "언제됨",
  description: "친구들과 되는 날을 같이 칠하고, 투표로 약속 날짜를 정해요.",
  openGraph: {
    title: "언제됨",
    description: "친구들과 되는 날을 같이 칠하고, 투표로 약속 날짜를 정해요.",
    siteName: "언제됨",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#fff6e5", colorScheme: "only light" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${jua.variable} ${gothic.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
