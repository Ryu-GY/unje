import Link from "next/link";
import { BackLink } from "@/components/back-link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-[18px] pb-6">
      <header className="flex items-center gap-2.5">
        <BackLink label="처음 화면으로" />
        <span className="font-display text-xl">언제됨</span>
      </header>
      <section className="rounded-3xl bg-white p-5">
        <h1 className="font-display text-2xl">없는 페이지예요</h1>
        <p className="mt-2 text-sm text-muted">주소가 잘못됐거나, 지워진 페이지일 수 있어요.</p>
        <Link
          href="/"
          className="mt-4 flex h-12 items-center justify-center rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
        >
          처음 화면으로 가기
        </Link>
      </section>
    </main>
  );
}
