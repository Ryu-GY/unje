"use client";

import { useActionState, useState } from "react";
import { dateLabel } from "@/lib/meeting-view";
import { createMeetingAction } from "@/app/actions";
import { addDays, eachDay, endOfNextMonth, monthBounds, nextMonths } from "@/lib/dates";
import { DISPLAY_NAME_MAX, MAX_DAYS, NAME_MAX } from "@/lib/meeting-rules";

export function CreateMeetingForm({ today, nickname }: { today: string; nickname: string }) {
  const [state, action, pending] = useActionState(createMeetingAction, undefined);
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(endOfNextMonth(today));
  // 오류가 나도 적은 이름이 지워지지 않게 직접 들고 있는다
  const [name, setName] = useState("");
  const [hostName, setHostName] = useState(nickname);
  const months = nextMonths(today, 4);
  const days = eachDay(start, end).length;

  // 달 버튼: 고른 달이 기간의 시작보다 앞이거나 이미 여러 달이 골라져 있으면 그 달 하나로,
  // 아니면 지금 시작 달부터 그 달까지로 넓힌다.
  function pickMonth(first: string) {
    const [, last] = monthBounds(first);
    const from = first < today ? today : first;
    const multi = start.slice(0, 7) !== end.slice(0, 7);
    if (multi || first < `${start.slice(0, 7)}-01`) {
      setStart(from);
      setEnd(last);
    } else {
      setEnd(last);
    }
  }

  return (
    <form action={action} className="flex flex-col gap-3 rounded-3xl bg-white p-4">
      <label className="flex flex-col gap-1 text-sm font-semibold">
        모임 이름
        <input
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={NAME_MAX}
          placeholder="예: 신년회 언제 볼래?"
          className="h-12 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">어느 달에 만날까요?</span>
        <div className="flex gap-1.5" role="group" aria-label="달 고르기">
          {months.map((first) => {
            const [, last] = monthBounds(first);
            const on = first <= end && last >= start;
            return (
              <button
                key={first}
                type="button"
                aria-pressed={on}
                onClick={() => pickMonth(first)}
                className={`h-10 flex-1 rounded-xl text-sm font-extrabold ${on ? "bg-ink text-cream" : "bg-soft text-ink"}`}
              >
                {Number(first.slice(5, 7))}월
              </button>
            );
          })}
        </div>
        <p className="text-xs text-muted">여러 달이면 첫 달과 마지막 달을 차례로 눌러요.</p>
      </div>

      <details className="group rounded-xl bg-soft px-3 py-2.5">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-x-2 gap-y-1 text-sm">
          <span>
            <b className="whitespace-nowrap">{dateLabel(start)} ~</b>{" "}
            <b className="whitespace-nowrap">{dateLabel(end)}</b>{" "}
            <span className="whitespace-nowrap text-muted">· {days}일</span>
          </span>
          <span className="shrink-0 text-xs font-semibold text-deep underline group-open:hidden">날짜 직접 고르기</span>
        </summary>
      <div className="mt-2.5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          시작일
          <input
            type="date"
            name="startDate"
            required
            min={today}
            value={start}
            onChange={(e) => {
              const next = e.target.value;
              if (!next) return;
              setStart(next);
              // 종료일이 시작일보다 앞이거나 90일을 넘게 되면, 시작 달의 다음 달 말일로 (최대 90일)
              const limit = addDays(next, MAX_DAYS - 1);
              if (end < next || end > limit) {
                const want = endOfNextMonth(next);
                setEnd(want < limit ? want : limit);
              }
            }}
            className="h-12 min-w-0 rounded-xl bg-white px-2.5 text-[15px] font-normal outline-none focus:ring-2 focus:ring-ring"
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
            onChange={(e) => e.target.value && setEnd(e.target.value)}
            className="h-12 min-w-0 rounded-xl bg-white px-2.5 text-[15px] font-normal outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
      </div>
      </details>
      <p className="-mt-1 text-xs leading-relaxed text-muted">
        {days > MAX_DAYS ? (
          <b className="text-[#C2410C]">지금 {days}일이에요. 기간은 최대 {MAX_DAYS}일까지예요. </b>
        ) : (
          <>기간은 최대 {MAX_DAYS}일까지 잡을 수 있어요. </>
        )} 모임은 종료일에서 30일이 지나면 자동으로 지워져요.
      </p>

      <label className="flex flex-col gap-1 text-sm font-semibold">
        이 모임에서 쓸 내 이름
        <input
          name="hostName"
          required
          maxLength={DISPLAY_NAME_MAX}
          value={hostName}
          onChange={(e) => setHostName(e.target.value)}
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
