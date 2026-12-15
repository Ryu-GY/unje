"use client";

import { useEffect, useMemo, useRef } from "react";
import { splitByDay, type DaySplit, type Slot } from "@/lib/availability";
import { dateLabel, type MeetingView } from "@/lib/meeting-view";
import { bestSlot } from "@/lib/poll-rules";
import { dayNumberColor, MonthGrid } from "./month-grid";

const EMPTY: DaySplit = { amOnly: 0, pmOnly: 0, allDay: 0 };

function isEveryone(s: DaySplit, n: number) {
  return n > 0 && (s.amOnly + s.allDay === n || s.pmOnly + s.allDay === n);
}


export function CalendarTab({
  meeting: m,
  selected,
  onSelect,
  onAddOption,
  isHost,
}: {
  meeting: MeetingView;
  selected: string | null;
  onSelect: (date: string) => void;
  onAddOption: (date: string, slot: Slot) => void;
  isHost: boolean;
}) {
  const n = m.people.length;
  const confirmedDate = m.poll?.confirmed
    ? m.poll.options.find((o) => o.id === m.poll!.confirmed!.optionId)?.date
    : undefined;
  const split = useMemo(
    () =>
      splitByDay(
        Object.values(m.availability).flatMap((byDate) =>
          Object.entries(byDate).map(([date, slot]) => ({ date, slot })),
        ),
      ),
    [m.availability],
  );
  // 날짜를 누르면 아래에 열리는 상세가 화면 밖에 있을 수 있어 보이는 곳까지 내려 준다
  const detailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (selected) detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selected]);

  return (
    <>
      <MonthGrid
        start={m.startDate}
        end={m.endDate}
        aside={
          <span className="inline-flex gap-2.5 text-xs text-muted">
            <Legend className="bg-am" label="오전" />
            <Legend className="bg-pm" label="오후" />
            <Legend className="bg-allday" label="종일" />
          </span>
        }
        renderDay={(date) => {
          const s = split.get(date) ?? EMPTY;
          const everyone = isEveryone(s, n);
          const isSel = date === selected;
          const isConfirmed = date === confirmedDate;
          const bars = [
            [s.amOnly, "bg-am"],
            [s.pmOnly, "bg-pm"],
            [s.allDay, "bg-allday"],
          ] as const;
          return (
            <button
              onClick={() => onSelect(date)}
              aria-pressed={isSel}
              aria-label={`${dateLabel(date)}요일, 종일 ${s.allDay}명, 오전만 ${s.amOnly}명, 오후만 ${s.pmOnly}명`}
              className={`flex h-[52px] w-full flex-col items-center gap-1.5 rounded-[14px] pt-1.5 ${
                everyone ? "bg-tint" : "bg-white"
              } ${
                isSel
                  ? "shadow-[0_0_0_2.5px_var(--color-ink)]"
                  : isConfirmed
                    ? "shadow-[0_0_0_2.5px_var(--color-allday)]"
                    : everyone
                    ? "shadow-[inset_0_0_0_2px_var(--color-ring)]"
                    : "shadow-[inset_0_0_0_1px_var(--color-line)]"
              }`}
            >
              <span className={`font-display text-sm leading-4 ${dayNumberColor(date)}`}>
                {Number(date.slice(8))}
              </span>
              <span className="flex w-full flex-col items-center gap-[3px]" aria-hidden="true">
                {bars.map(([v, color], i) => (
                  <span key={i} className="flex h-[5px] w-[min(30px,calc(100%-6px))] overflow-hidden rounded-[3px] bg-track">
                    <span className={`rounded-[3px] ${color}`} style={{ width: `${(v / Math.max(n, 1)) * 100}%` }} />
                  </span>
                ))}
              </span>
            </button>
          );
        }}
      />

      {selected ? (
        <div ref={detailRef} className="scroll-mb-4">
        <DayDetail
          meeting={m}
          date={selected}
          split={split.get(selected) ?? EMPTY}
          onAddOption={onAddOption}
          isHost={isHost}
        />
        </div>
      ) : (
        <p className="rounded-3xl bg-white px-4 py-5 text-center text-sm text-muted">
          날짜를 누르면 누가 언제 되는지 보여요.
        </p>
      )}
    </>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`h-[5px] w-3 rounded-[3px] ${className}`} />
      {label}
    </span>
  );
}

function DayDetail({
  meeting: m,
  date,
  split,
  onAddOption,
  isHost,
}: {
  meeting: MeetingView;
  date: string;
  split: DaySplit;
  onAddOption: (date: string, slot: Slot) => void;
  isHost: boolean;
}) {
  const n = m.people.length;
  const names = (want: Slot | null) => {
    const list = m.people.filter((p) => (m.availability[p.id]?.[date] ?? null) === want).map((p) => p.name);
    return list.length ? list.join(" · ") : "없어요";
  };
  const already = m.poll?.options.some((o) => o.date === date) ?? false;
  const pollOpen = m.poll?.status === "open";
  const canAdd = pollOpen && !already;
  const groups = [
    { label: "종일", dot: "bg-allday", text: split.allDay === n ? "모두 돼요" : names("all_day") },
    { label: "오전만", dot: "bg-am", text: names("am") },
    { label: "오후만", dot: "bg-pm", text: names("pm") },
    { label: "안 돼요", dot: "bg-[#D9CBBE]", text: names(null), muted: true },
  ];

  return (
    <section className="flex flex-col gap-2 rounded-3xl bg-white px-4 pt-3 pb-3.5">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-xl">{dateLabel(date)}요일</h2>
        {isEveryone(split, n) && (
          <span className="rounded-full bg-peach px-2.5 py-[3px] text-xs font-extrabold text-deep">모두 돼요</span>
        )}
      </div>
      <dl className="flex flex-col gap-1">
        {groups.map((g) => (
          <div key={g.label} className="flex items-baseline gap-2 text-[13px] leading-normal">
            <dt className="inline-flex w-[62px] shrink-0 items-center gap-[5px] text-muted">
              <span className={`size-2 rounded-full ${g.dot}`} />
              {g.label}
            </dt>
            <dd className={g.muted ? "text-muted" : ""}>{g.text}</dd>
          </div>
        ))}
      </dl>
      {isHost && m.poll?.status === "open" && (
      <button
        disabled={!canAdd}
        onClick={() => onAddOption(date, bestSlot(split))}
        className="h-[46px] rounded-2xl bg-ink text-[15px] font-extrabold text-cream disabled:bg-soft disabled:text-muted"
      >
        {already
          ? "이미 투표 후보에 있어요"
          : !m.poll
            ? "투표가 열리면 후보에 넣을 수 있어요"
            : !pollOpen
              ? "투표가 끝났어요"
              : "이 날을 투표 후보에 넣기"}
      </button>
      )}
    </section>
  );
}
