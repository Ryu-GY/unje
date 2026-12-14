"use client";

import { useActionState } from "react";
import { joinMeetingAction } from "@/app/actions";
import { DISPLAY_NAME_MAX } from "@/lib/meeting-rules";

export function JoinForm({ meetingId, nickname }: { meetingId: string; nickname: string }) {
  const [state, action, pending] = useActionState(joinMeetingAction.bind(null, meetingId), undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        이 모임에서 쓸 내 이름
        <input
          name="displayName"
          required
          maxLength={DISPLAY_NAME_MAX}
          defaultValue={nickname}
          className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      <p className="-mt-1 text-xs text-muted">친구들이 알아볼 이름으로 해 주세요. {DISPLAY_NAME_MAX}자까지 돼요.</p>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="h-[52px] rounded-2xl bg-ink text-[15px] font-extrabold text-cream disabled:opacity-60"
      >
        {pending ? "들어가는 중…" : "참여하기"}
      </button>
    </form>
  );
}
