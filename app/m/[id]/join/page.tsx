import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { JoinForm } from "@/components/join-form";
import { KakaoButton } from "@/components/kakao-button";
import { auth } from "@/lib/auth";
import { dateLabel } from "@/lib/meeting-view";
import { defaultDisplayName, MAX_PEOPLE } from "@/lib/meeting-rules";
import { getMeetingSummary } from "@/lib/meetings";

export async function generateMetadata({ params }: PageProps<"/m/[id]/join">): Promise<Metadata> {
  const { id } = await params;
  const meeting = await getMeetingSummary(id);
  if (!meeting) return { title: "언제됨" };
  const title = `「${meeting.name}」 언제 될지 같이 정해요`;
  const description = `${dateLabel(meeting.startDate)} ~ ${dateLabel(meeting.endDate)} · 되는 날만 칠하면 투표로 날짜를 정해요.`;
  return { title, description, openGraph: { title, description, siteName: "언제됨", locale: "ko_KR", type: "website", images: ["/opengraph-image"] } };
}

async function Invite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meeting = await getMeetingSummary(id);
  if (!meeting) {
    return (
      <section className="rounded-3xl bg-white p-5">
        <h1 className="font-display text-2xl">모임을 찾을 수 없어요</h1>
        <p className="mt-2 text-sm text-muted">링크가 잘못됐거나, 모임이 끝나서 지워졌을 수 있어요.</p>
        <Link
          href="/"
          className="mt-4 flex h-12 items-center justify-center rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
        >
          처음 화면으로 가기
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
      <ol className="flex flex-col gap-1.5 rounded-2xl bg-soft px-4 py-3 text-sm leading-relaxed">
        <li>
          <b className="text-deep">1.</b> 달력에 내가 되는 날을 칠해요
        </li>
        <li>
          <b className="text-deep">2.</b> 다 같이 되는 날 중에서 투표해요
        </li>
        <li>
          <b className="text-deep">3.</b> 가장 많이 고른 날로 약속이 정해져요
        </li>
      </ol>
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
