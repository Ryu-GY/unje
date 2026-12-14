"use client";

import { useState, useTransition } from "react";
import type { Slot } from "@/lib/availability";
import { addDays, todaySeoul } from "@/lib/dates";
import { dateLabel, SLOT_NAME, type MeetingView } from "@/lib/meeting-view";
import { MAX_OPTIONS, MIN_OPTIONS, suggestOptions } from "@/lib/poll-rules";

export type OpenPollInput = { options: { date: string; slot: Slot }[]; deadline: string };

/** 투표 열기 (F-07). 되는 사람이 많은 날을 추천하고, 모두 되는 날은 미리 골라 둔다. */
export function OpenPollForm({
  meeting: m,
  onOpen,
  onCancel,
}: {
  meeting: MeetingView;
  onOpen: (input: OpenPollInput) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const today = todaySeoul();
  const suggestions = suggestOptions(m, today);
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(suggestions.filter((s) => s.everyone).slice(0, MAX_OPTIONS).map((s) => s.date)),
  );
  const [deadline, setDeadline] = useState(addDays(today, 1));
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const notYet = m.people.filter((p) => !p.inputDone);

  function toggle(date: string) {
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(date)) next.delete(date);
      else if (next.size < MAX_OPTIONS) next.add(date);
      return next;
    });
  }

  function submit() {
    setError(null);
    const options = suggestions.filter((s) => picked.has(s.date)).map(({ date, slot }) => ({ date, slot }));
    start(async () => {
      const e = await onOpen({ options, deadline });
      if (e) setError(e);
    });
  }

  const missing = (date: string, slot: Slot) =>
    m.people
      .filter((p) => {
        const s = m.availability[p.id]?.[date];
        const ok = s === "all_day" || (slot !== "all_day" && s === slot);
        return !ok;
      })
      .map((p) => p.name);

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white px-4 py-4">
      <div>
        <h2 className="font-display text-xl">투표 열기</h2>
        <p className="mt-1 text-xs leading-normal text-muted">
          후보를 {MIN_OPTIONS}~{MAX_OPTIONS}개 골라요. 되는 사람이 많은 날부터 보여 주고, 모두 되는 날은 미리 골라 뒀어요.
        </p>
      </div>

      {notYet.length > 0 && (
        <p className="rounded-2xl bg-soft px-3 py-2 text-xs leading-normal text-deep">
          아직 일정을 안 넣은 사람이 있어요: <b>{notYet.map((p) => p.name).join(" · ")}</b>. 지금 열어도 되지만, 기다리면 더
          정확해요.
        </p>
      )}

      {suggestions.length === 0 ? (
        <p className="py-3 text-center text-sm text-muted">
          아직 되는 날이 하나도 없어요.
          <br />
          내 일정 탭에서 되는 날을 먼저 칠해 주세요.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {suggestions.map((s) => {
            const on = picked.has(s.date);
            const out = missing(s.date, s.slot);
            return (
              <li key={s.date}>
                <button
                  type="button"
                  onClick={() => toggle(s.date)}
                  aria-pressed={on}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left ${
                    on ? "bg-[#FFF1E6] shadow-[inset_0_0_0_2px_var(--color-ring)]" : "bg-soft"
                  }`}
                >
                  <span
                    className={`flex size-6 shrink-0 items-center justify-center rounded-[8px] ${
                      on ? "bg-allday" : "bg-white shadow-[inset_0_0_0_2px_#E3D3C2]"
                    }`}
                    aria-hidden="true"
                  >
                    {on && (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-1.5">
                      <span className="font-display text-base">{dateLabel(s.date)}</span>
                      <span className="text-xs font-extrabold text-deep">{SLOT_NAME[s.slot]}</span>
                      <span className="ml-auto text-xs font-extrabold">
                        {s.everyone ? "모두 돼요" : `${s.count}/${m.people.length}명`}
                      </span>
                    </span>
                    {out.length > 0 && <span className="block truncate text-xs text-muted">안 되는 사람: {out.join(" · ")}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <label className="flex items-center gap-2 text-sm font-semibold">
        마감일
        <input
          type="date"
          value={deadline}
          min={today}
          onChange={(e) => e.target.value && setDeadline(e.target.value)}
          className="h-11 flex-1 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring"
        />
      </label>
      <p className="-mt-2 text-xs text-muted">마감일 밤 12시에 가장 많이 고른 날로 자동으로 정해져요.</p>

      {error && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="h-[52px] flex-1 rounded-2xl bg-soft text-[15px] font-extrabold">
            취소
          </button>
        )}
        <button
          type="button"
          onClick={submit}
          disabled={pending || picked.size < MIN_OPTIONS}
          className="h-[52px] flex-[2] rounded-2xl bg-ink text-[15px] font-extrabold text-cream disabled:bg-peach disabled:text-deep"
        >
          {pending ? "여는 중…" : `후보 ${picked.size}개로 투표 열기`}
        </button>
      </div>
    </section>
  );
}
