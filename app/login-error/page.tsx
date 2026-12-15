import Link from "next/link";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { KakaoButton } from "@/components/kakao-button";

const MESSAGES: Record<string, string> = {
  AccessDenied: "카카오 로그인을 취소했거나, 동의하지 않은 항목이 있어요.",
  OAuthCallbackError: "카카오 로그인을 취소했거나, 잠깐 연결이 안 됐어요.",
  Configuration: "로그인 설정에 문제가 있어요. 잠시 뒤에 다시 해 주세요.",
};

/** 돌아갈 곳은 우리 사이트 안의 주소만 받는다. */
function safePath(url: string | undefined): string {
  if (!url) return "/";
  try {
    const u = new URL(url, "https://unjedoem.vercel.app");
    return u.pathname.startsWith("/") && !u.pathname.startsWith("//") ? `${u.pathname}${u.search}` : "/";
  } catch {
    return "/";
  }
}

async function Body({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const error = typeof sp.error === "string" ? sp.error : "";
  const back = safePath(typeof sp.callbackUrl === "string" ? sp.callbackUrl : undefined);
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-5">
      <div>
        <h1 className="font-display text-2xl">로그인하지 못했어요</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {MESSAGES[error] ?? "카카오 로그인 중에 문제가 생겼어요."} 다시 시도해 주세요.
        </p>
      </div>
      <KakaoButton redirectTo={back} />
      <Link href={back} className="flex h-12 items-center justify-center rounded-[14px] bg-soft text-[15px] font-extrabold">
        돌아가기
      </Link>
    </section>
  );
}

export default function LoginErrorPage({ searchParams }: PageProps<"/login-error">) {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-[18px] pb-6">
      <header className="flex items-center gap-2.5">
        <BackLink label="처음 화면으로" />
        <span className="font-display text-xl">언제됨</span>
      </header>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-sand" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
