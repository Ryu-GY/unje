import { Suspense } from "react";

async function Invite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <p className="text-neutral-600">모임 {id}에 초대받았어요.</p>;
}

export default function JoinPage({ params }: PageProps<"/m/[id]/join">) {
  return (
    <main className="mx-auto w-full max-w-md p-6">
      <h1 className="text-xl font-bold">모임 참여</h1>
      <Suspense>
        <Invite params={params} />
      </Suspense>
      {/* TODO: 카카오 로그인 후 표시 이름 확인하고 참여 (F-03) */}
    </main>
  );
}
