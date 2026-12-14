import { signInWithKakao } from "@/app/actions";

/** 카카오 로그인 버튼. 로그인 후 redirectTo로 돌아온다. */
export function KakaoButton({ redirectTo }: { redirectTo: string }) {
  return (
    <form action={signInWithKakao.bind(null, redirectTo)}>
      <button className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FEE500] text-[15px] font-extrabold text-black/85">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 3C6.48 3 2 6.58 2 11c0 2.83 1.84 5.31 4.6 6.73l-.95 3.5c-.08.3.26.54.52.37l4.13-2.75c.56.08 1.13.12 1.7.12 5.52 0 10-3.58 10-8S17.52 3 12 3z" />
        </svg>
        카카오로 시작하기
      </button>
    </form>
  );
}
