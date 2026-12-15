import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MeetingScreen } from "@/components/meeting/meeting-screen";
import { auth } from "@/lib/auth";
import { demoMeeting } from "@/lib/demo";
import { getMeetingView } from "@/lib/meetings";

async function Meeting({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (id === "demo") return <MeetingScreen initial={demoMeeting()} demo />;

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/m/${id}/join`);

  const view = await getMeetingView(id, userId);
  if (view === "not-member") redirect(`/m/${id}/join`);
  if (!view) {
    return (
      <main className="mx-auto w-full max-w-[430px] p-6">
        <h1 className="font-display text-2xl">모임을 찾을 수 없어요</h1>
        <p className="mt-2 text-sm text-muted">링크가 잘못됐거나, 모임이 끝나서 지워졌을 수 있어요.</p>
        <Link
          href="/"
          className="mt-4 flex h-12 items-center justify-center rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
        >
          처음 화면으로 가기
        </Link>
      </main>
    );
  }
  const { new: justCreated, tab } = await searchParams;
  // 아직 내 일정을 안 넣었으면 할 일부터: '내 일정' 탭으로 연다
  const meDone = view.people.find((p) => p.id === view.meId)?.inputDone ?? true;
  const initialTab = tab === "mine" || tab === "vote" || tab === "calendar" ? tab : meDone ? "calendar" : "mine";
  return <MeetingScreen key={view.id} initial={view} justCreated={justCreated === "1"} initialTab={initialTab} />;
}

export default function MeetingPage({ params, searchParams }: PageProps<"/m/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto mt-6 h-8 w-48 animate-pulse rounded-xl bg-sand" />}>
      <Meeting params={params} searchParams={searchParams} />
    </Suspense>
  );
}
