import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-8 pb-6">
      <Link href="/" className="font-display text-xl">
        언제됨
      </Link>
      <section className="rounded-3xl bg-white p-5">
        <h1 className="font-display text-2xl">없는 페이지예요</h1>
        <p className="mt-2 text-sm text-muted">주소가 잘못됐거나, 지워진 페이지일 수 있어요.</p>
        <Link href="/" className="mt-4 inline-block text-sm underline">
          언제됨 처음으로
        </Link>
      </section>
    </main>
  );
}
