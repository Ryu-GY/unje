import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions";
import { KakaoButton } from "@/components/kakao-button";
import { auth } from "@/lib/auth";
import { todaySeoul } from "@/lib/dates";
import { homeTasks, meetingStatus } from "@/lib/home-tasks";
import { dateLabel, SLOT_NAME } from "@/lib/meeting-view";
import { listMyMeetings } from "@/lib/meetings";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-8 pb-28">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-sand" />}>
        <HomeBody />
      </Suspense>
    </main>
  );
}

function PrivacyLink() {
  return (
    <Link href="/privacy" className="mt-auto pt-6 text-center text-xs text-muted underline">
      개인정보 처리방침
    </Link>
  );
}

async function HomeBody() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    return (
      <>
        <header>
          <h1 className="font-display text-[34px] leading-tight">언제됨</h1>
          <p className="mt-1 text-[15px] text-muted">되는 날을 같이 칠하고, 겹친 날 중에서 투표로 약속을 정해요.</p>
        </header>
        <KakaoButton redirectTo="/" />
        <Link href="/m/demo" className="text-center text-sm text-muted underline">
          로그인 없이 예시 모임 둘러보기
        </Link>
        <PrivacyLink />
      </>
    );
  }

  const today = todaySeoul();
  const mine = await listMyMeetings(user.id);
  const tasks = homeTasks(mine, today);
  const active = mine.filter((m) => m.endDate >= today);
  const ended = mine.filter((m) => m.endDate < today);

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="font-display text-[28px] leading-tight">언제됨</h1>
        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold">
            {user.name ?? "나"} <span aria-hidden="true">▾</span>
          </summary>
          <form action={signOutAction} className="absolute top-10 right-0 z-10">
            <button className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold whitespace-nowrap shadow-[0_8px_24px_rgba(59,42,26,0.18)]">
              로그아웃
            </button>
          </form>
        </details>
      </header>

      {mine.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-3xl bg-white px-5 py-8 text-center">
          <p className="font-display text-xl">첫 모임을 만들어 볼까요?</p>
          <p className="text-sm leading-relaxed text-muted">
            모임을 만들고 친구들에게 링크를 보내면,
            <br />
            다 같이 되는 날을 칠하고 투표로 정해요.
          </p>
          <Link href="/new" className="mt-2 rounded-2xl bg-ink px-5 py-3 text-[15px] font-extrabold text-cream">
            새 모임 만들기
          </Link>
          <p className="mt-1 text-xs text-muted">친구에게 받은 링크가 있으면 그 링크로 들어가면 돼요.</p>
        </section>
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="px-1 font-display text-xl">
              {tasks.length ? `지금 할 일 ${tasks.length}개` : "지금 할 일"}
            </h2>
            {tasks.length === 0 ? (
              <p className="rounded-3xl bg-white px-4 py-4 text-center text-sm text-muted">
                지금은 할 일이 없어요. 친구들을 기다리는 중이에요.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {tasks.map((t) => (
                  <li key={`${t.meetingId}-${t.kind}`} className="flex flex-col gap-2 rounded-3xl bg-peach p-4">
                    <div>
                      <p className="font-display text-lg leading-tight">{t.name}</p>
                      <p className="mt-0.5 text-sm font-semibold text-deep">{t.line}</p>
                    </div>
                    <Link
                      href={t.href}
                      className="flex h-11 items-center justify-center rounded-2xl bg-ink text-[15px] font-extrabold text-cream"
                    >
                      {t.action}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {active.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="px-1 font-display text-xl">내 모임</h2>
              <ul className="flex flex-col overflow-hidden rounded-3xl bg-white">
                {active.map((m) => (
                  <li key={m.id} className="border-b border-line last:border-b-0">
                    <Link href={`/m/${m.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-4 py-3.5">
                      <span className="min-w-0 flex-1 basis-32">
                        <span className="block truncate font-display text-lg leading-tight">{m.name}</span>
                        <span className="text-xs text-muted">
                          {m.isHost ? "방장 · " : ""}
                          {m.people}명
                        </span>
                      </span>
                      <span className="ml-auto text-right text-xs font-semibold text-deep">
                        {m.confirmedDate
                          ? `${dateLabel(m.confirmedDate)} ${m.confirmedSlot ? SLOT_NAME[m.confirmedSlot] : ""} 확정`
                          : meetingStatus(m, today)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {ended.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer list-none px-1 text-sm font-semibold text-muted">
                지난 모임 {ended.length}개 <span className="group-open:hidden">보기</span>
                <span className="hidden group-open:inline">접기</span>
              </summary>
              <ul className="mt-2 flex flex-col overflow-hidden rounded-3xl bg-white opacity-70">
                {ended.map((m) => (
                  <li key={m.id} className="border-b border-line last:border-b-0">
                    <Link href={`/m/${m.id}`} className="flex items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1 truncate font-display text-base">{m.name}</span>
                      <span className="shrink-0 text-xs text-muted">
                        {m.confirmedDate ? `${dateLabel(m.confirmedDate)} 확정` : "끝남"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <PrivacyLink />

      {mine.length > 0 && (
      <Link
        href="/new"
        aria-label="새 모임 만들기"
        className="fixed bottom-6 z-20 flex h-14 items-center gap-1.5 rounded-full bg-ink px-5 text-[15px] font-extrabold text-cream shadow-[0_8px_24px_rgba(59,42,26,0.3)]"
        style={{ right: "max(18px, calc(50vw - 215px + 18px))" }}
      >
        <span aria-hidden="true" className="text-2xl leading-none">
          +
        </span>
        새 모임
      </Link>
      )}
    </>
  );
}
