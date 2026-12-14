import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { JoinForm } from "@/components/join-form";
import { KakaoButton } from "@/components/kakao-button";
import { auth } from "@/lib/auth";
import { dateLabel } from "@/lib/meeting-view";
import { defaultDisplayName, MAX_PEOPLE } from "@/lib/meeting-rules";
import { getMeetingSummary } from "@/lib/meetings";

async function Invite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meeting = await getMeetingSummary(id);
  if (!meeting) {
    return (
      <section className="rounded-3xl bg-white p-5">
        <h1 className="font-display text-2xl">모임을 찾을 수 없어요</h1>
        <p className="mt-2 text-sm text-muted">링크가 잘못됐거나, 모임이 끝나서 지워졌을 수 있어요.</p>
        <Link href="/" className="mt-4 inline-block text-sm underline">
          언제됨 처음으로
        </Link>
      </section>
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (userId && meeting.people.some((p) => p.userId === userId)) redirect(`/m/${id}`);
  const full = meeting.people.length >= MAX_PEOPLE;

  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-5">
      <div>
        <p className="text-sm font-extrabold text-deep">모임에 초대받았어요</p>
        <h1 className="mt-1 font-display text-[28px] leading-tight">{meeting.name}</h1>
        <p className="mt-1 text-sm text-muted">
          {dateLabel(meeting.startDate)} ~ {dateLabel(meeting.endDate)} 중에서 정해요
        </p>
        <p className="mt-2 text-sm">
          {meeting.people.map((p) => p.displayName).join(" · ")}{" "}
          <span className="text-muted">({meeting.people.length}명 참여 중)</span>
        </p>
      </div>
      {full ? (
        <p className="text-sm font-semibold text-[#C2410C]">이 모임은 이미 {MAX_PEOPLE}명이 꽉 찼어요.</p>
      ) : userId ? (
        <JoinForm meetingId={id} nickname={defaultDisplayName(session?.user?.name)} />
      ) : (
        <>
          <p className="text-sm text-muted">카카오로 로그인하면 바로 참여할 수 있어요. 다른 기기에서도 같은 계정으로 다시 들어와요.</p>
          <KakaoButton redirectTo={`/m/${id}/join`} />
        </>
      )}
    </section>
  );
}

export default function JoinPage({ params }: PageProps<"/m/[id]/join">) {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-[18px] pt-8 pb-6">
      <Link href="/" className="font-display text-xl">
        언제됨
      </Link>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-sand" />}>
        <Invite params={params} />
      </Suspense>
    </main>
  );
}
