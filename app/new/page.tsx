import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/back-link";
import { CreateMeetingForm } from "@/components/create-meeting-form";
import { auth } from "@/lib/auth";
import { todaySeoul } from "@/lib/dates";
import { defaultDisplayName } from "@/lib/meeting-rules";

async function Form() {
  const user = (await auth())?.user;
  if (!user?.id) redirect("/");
  return <CreateMeetingForm today={todaySeoul()} nickname={defaultDisplayName(user.name)} />;
}

export default function NewMeetingPage() {
  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-3 px-[18px] pt-[18px] pb-6">
      <header className="flex items-center gap-2.5">
        <BackLink />
        <h1 className="font-display text-[24px]">새 모임 만들기</h1>
      </header>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-sand" />}>
        <Form />
      </Suspense>
    </main>
  );
}
