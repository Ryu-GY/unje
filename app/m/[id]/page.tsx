import Link from "next/link";
import { Suspense } from "react";
import { MeetingScreen } from "@/components/meeting/meeting-screen";
import { demoMeeting } from "@/lib/demo";

async function Meeting({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // TODO: DB 연결 후 getMeetingView(id)로 바꾼다. 지금은 /m/demo만 데이터가 있다.
  if (id === "demo") return <MeetingScreen initial={demoMeeting()} demo />;
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <h1 className="font-display text-2xl">모임 {id}</h1>
      <p className="mt-2 text-sm text-muted">
        아직 DB가 연결되지 않았어요. <Link className="underline" href="/m/demo">데모 모임</Link>에서 화면을 볼 수 있어요.
      </p>
    </main>
  );
}

export default function MeetingPage({ params }: PageProps<"/m/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto mt-6 h-8 w-48 animate-pulse rounded-xl bg-sand" />}>
      <Meeting params={params} />
    </Suspense>
  );
}
