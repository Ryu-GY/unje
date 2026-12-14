import { Suspense } from "react";

async function MeetingTitle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <h1 className="text-xl font-bold">모임 {id}</h1>;
}

export default function MeetingPage({ params }: PageProps<"/m/[id]">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <Suspense fallback={<div className="h-7 w-40 animate-pulse rounded bg-neutral-200" />}>
        <MeetingTitle params={params} />
      </Suspense>
      {/* TODO: 달력 / 내 일정 / 투표 탭 (F-04 ~ F-09) */}
    </main>
  );
}
