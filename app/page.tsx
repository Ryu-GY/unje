import Link from "next/link";
import { signIn } from "@/lib/auth";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">언제됨</h1>
      <p className="text-neutral-600">
        되는 날을 달력에 같이 칠하고, 겹친 날 중에서 투표로 약속을 정해요.
      </p>
      {/* TODO: 카카오 로그인, 모임 만들기 폼, 내가 참여한 모임 목록 (F-01) */}
      <form
        action={async () => {
          "use server";
          await signIn("kakao");
        }}
      >
        <button className="w-full rounded-xl bg-[#FEE500] px-4 py-3 font-semibold text-black/85">
          카카오로 시작하기
        </button>
      </form>
      <Link href="/privacy" className="text-center text-xs text-muted underline">
        개인정보 처리방침
      </Link>
    </main>
  );
}
