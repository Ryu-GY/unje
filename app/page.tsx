import Link from "next/link";
import { Suspense } from "react";
import { signOutAction } from "@/app/actions";
import { CreateMeetingForm } from "@/components/create-meeting-form";
import { KakaoButton } from "@/components/kakao-button";
import { auth } from "@/lib/auth";
import { todaySeoul } from "@/lib/dates";
import { dateLabel } from "@/lib/meeting-view";
import { defaultDisplayName } from "@/lib/meeting-rules";
import { listMyMeetings } from "@/lib/meetings";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-8 pb-6">
      <header>
        <h1 className="font-display text-[34px] leading-tight">언제됨</h1>
        <p className="mt-1 text-[15px] text-muted">되는 날을 같이 칠하고, 겹친 날 중에서 투표로 약속을 정해요.</p>
      </header>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-sand" />}>
        <HomeBody />
      </Suspense>
      <Link href="/privacy" className="mt-auto text-center text-xs text-muted underline">
        개인정보 처리방침
      </Link>
    </main>
  );
}

async function HomeBody() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    return (
      <div className="flex flex-col gap-3">
        <KakaoButton redirectTo="/" />
        <Link href="/m/demo" className="text-center text-sm text-muted underline">
          로그인 없이 예시 모임 둘러보기
        </Link>
      </div>
    );
  }

  const mine = await listMyMeetings(user.id);
  return (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm">
          <b>{user.name ?? "카카오 사용자"}</b> 님, 반가워요.
        </p>
        <form action={signOutAction}>
          <button className="text-xs text-muted underline">로그아웃</button>
        </form>
      </div>

      <CreateMeetingForm today={todaySeoul()} nickname={defaultDisplayName(user.name)} />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-display text-xl">내 모임</h2>
        {mine.length === 0 ? (
          <p className="rounded-3xl bg-white px-4 py-5 text-center text-sm text-muted">
            아직 참여한 모임이 없어요. 위에서 만들거나, 친구에게 받은 링크로 들어가 보세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {mine.map((m) => (
              <li key={m.id}>
                <Link href={`/m/${m.id}`} className="flex items-center gap-3 rounded-[20px] bg-white px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-display text-lg">{m.name}</span>
                    <span className="text-xs text-muted">
                      {m.confirmedDate
                        ? `${dateLabel(m.confirmedDate)}로 정해졌어요`
                        : `${dateLabel(m.startDate)} ~ ${dateLabel(m.endDate)}`}
                    </span>
                  </span>
                  {m.isHost && (
                    <span className="rounded-full bg-peach px-2 py-0.5 text-[11px] font-extrabold text-deep">방장</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
