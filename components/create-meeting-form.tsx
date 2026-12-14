"use client";

import { useActionState, useState } from "react";
import { createMeetingAction } from "@/app/actions";
import { addDays, endOfNextMonth } from "@/lib/dates";
import { DISPLAY_NAME_MAX, MAX_DAYS, NAME_MAX } from "@/lib/meeting-rules";

export function CreateMeetingForm({ today, nickname }: { today: string; nickname: string }) {
  const [state, action, pending] = useActionState(createMeetingAction, undefined);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(endOfNextMonth(today));

  return (
    <form action={action} className="flex flex-col gap-3 rounded-3xl bg-white p-4">
      <h2 className="font-display text-xl">새 모임 만들기</h2>

      <label className="flex flex-col gap-1 text-sm font-semibold">
        모임 이름
        <input
          name="name"
          required
          maxLength={NAME_MAX}
          placeholder="예: 신년회 언제 볼래?"
          className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          시작일
          <input
            type="date"
            name="startDate"
            required
            min={today}
            value={start}
            onChange={(e) => {
              setStart(e.target.value);
              if (end < e.target.value) setEnd(e.target.value);
            }}
            className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          종료일
          <input
            type="date"
            name="endDate"
            required
            min={start}
            max={addDays(start, MAX_DAYS - 1)}
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      </div>
      <p className="-mt-1 text-xs leading-relaxed text-muted">
        기간은 최대 {MAX_DAYS}일까지 잡을 수 있어요. 모임은 종료일에서 30일이 지나면 자동으로 지워져요.
      </p>

      <label className="flex flex-col gap-1 text-sm font-semibold">
        이 모임에서 쓸 내 이름
        <input
          name="hostName"
          required
          maxLength={DISPLAY_NAME_MAX}
          defaultValue={nickname}
          className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="h-[52px] rounded-2xl bg-ink text-[15px] font-extrabold text-cream disabled:opacity-60"
      >
        {pending ? "만드는 중…" : "모임 만들고 링크 받기"}
      </button>
    </form>
  );
}
