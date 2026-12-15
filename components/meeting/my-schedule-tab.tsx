"use client";

import { useDismiss } from "@/lib/use-dismiss";
import { useEffect, useState, useTransition } from "react";
import { applyBrush, availableFromBusy, covers, type Slot } from "@/lib/availability";
import { eachDay, todaySeoul } from "@/lib/dates";
import { dateLabel, SLOT_NAME, type MeetingView } from "@/lib/meeting-view";
import { dayNumberColor, MonthGrid } from "./month-grid";

type Mode = "free" | "busy";
type Marks = Record<string, Slot>;

const MODES: [Mode, string][] = [
  ["free", "되는 날 칠하기"],
  ["busy", "안 되는 날 칠하기"],
];
const BRUSHES: Slot[] = ["am", "pm", "all_day"];
const FILL_NAME: Record<Slot, string> = { am: "오전으로", pm: "오후로", all_day: "종일로" };

function sameMarks(a: Marks, b: Marks) {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}

/**
 * 내 일정. 두 방식은 칠한 내용을 따로 가진다. 자동 저장은 없고 '저장하기'를 눌러야 저장된다.
 * 저장 안 한 채 방식을 바꾸면 경고를 띄우고, 확인하면 그 방식의 저장 안 한 내용을 버리고 넘어간다.
 */
export function MyScheduleTab({
  meeting: m,
  saved,
  onSave,
  onDirtyChange,
}: {
  meeting: MeetingView;
  saved: Marks;
  /** 저장에 실패하면 사용자에게 보여 줄 문장을, 성공하면 null을 돌려준다. */
  onSave: (map: Marks) => Promise<string | null>;
  /** 저장 안 한 내용이 있는지 알린다. 다른 탭으로 갈 때 경고하려고 쓴다. */
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const today = todaySeoul();
  const [saving, startSaving] = useTransition();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("free");
  const [brush, setBrush] = useState<Slot>("all_day");
  const [draft, setDraft] = useState<Record<Mode, Marks>>({ free: saved, busy: {} });
  const [stored, setStored] = useState<Record<Mode, Marks>>({ free: saved, busy: {} });
  const [asking, setAsking] = useState<Mode | null>(null);
  useDismiss(asking !== null, () => setAsking(null));

  const busyMode = mode === "busy";
  const marks = draft[mode];
  const dirty = !sameMarks(marks, stored[mode]);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  const count = Object.keys(marks).length;

  function paint(date: string) {
    if (date < today) return;
    setDraft((d) => {
      const next = { ...d[mode] };
      const v = applyBrush(next[date] ?? null, brush);
      if (v) next[date] = v;
      else delete next[date];
      return { ...d, [mode]: next };
    });
  }

  function fillAll() {
    if (busyMode) {
      setDraft((d) => ({
        ...d,
        busy: Object.fromEntries(Object.entries(d.busy).filter(([date]) => date < today)),
      }));
      return;
    }
    // 지난 날짜는 그대로 두고 오늘부터만 칠한다
    const all: Marks = Object.fromEntries(Object.entries(marks).filter(([date]) => date < today));
    for (const date of eachDay(m.startDate, m.endDate)) if (date >= today) all[date] = brush;
    setDraft((d) => ({ ...d, free: all }));
  }

  function save() {
    let result: Marks = marks;
    if (busyMode) {
      // 지난 날짜는 원래 저장된 대로 두고, 오늘부터만 안 되는 날을 뒤집어 넣는다
      result = Object.fromEntries(Object.entries(saved).filter(([date]) => date < today));
      for (const date of eachDay(m.startDate, m.endDate)) {
        if (date < today) continue;
        const ok = availableFromBusy(marks[date] ?? null);
        if (ok) result[date] = ok;
      }
    }
    const snapshot = marks;
    setSaveError(null);
    startSaving(async () => {
      const error = await onSave(result);
      if (error) setSaveError(error);
      else setStored((s) => ({ ...s, [mode]: snapshot }));
    });
  }

  function pickMode(next: Mode) {
    if (next === mode) return;
    if (dirty) setAsking(next);
    else setMode(next);
  }

  function confirmSwitch() {
    if (!asking) return;
    setDraft((d) => ({ ...d, [mode]: stored[mode] }));
    setMode(asking);
    setAsking(null);
  }

  return (
    <>
      <section className="flex flex-col gap-2 rounded-3xl bg-white px-3.5 py-3">
        <div className="flex gap-[3px] rounded-xl bg-soft p-[3px]" role="radiogroup" aria-label="칠하는 방식">
          {MODES.map(([key, label]) => (
            <button
              key={key}
              role="radio"
              aria-checked={mode === key}
              onClick={() => pickMode(key)}
              className={`h-10 flex-1 rounded-[10px] text-[13px] font-extrabold ${
                mode === key ? "bg-white text-ink shadow-[0_1px_3px_rgba(59,42,26,0.12)]" : "text-muted"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5" role="radiogroup" aria-label="시간대">
          {BRUSHES.map((k) => {
            const on = brush === k;
            const top = covers(k, "am") ? (busyMode ? "hatch" : "bg-am") : "bg-white";
            const bottom = covers(k, "pm") ? (busyMode ? "hatch" : "bg-pm") : "bg-white";
            return (
              <button
                key={k}
                role="radio"
                aria-checked={on}
                onClick={() => setBrush(k)}
                className={`flex h-[42px] flex-1 items-center justify-center gap-[7px] rounded-[14px] text-sm font-extrabold ${
                  on ? "bg-ink text-cream" : "bg-soft text-ink"
                }`}
              >
                <span
                  className={`flex size-4 flex-col overflow-hidden rounded-full ${
                    on ? "shadow-[0_0_0_1.5px_var(--color-cream)]" : "shadow-[0_0_0_1.5px_#E9D8C6]"
                  }`}
                  aria-hidden="true"
                >
                  <span className={`flex-1 ${top}`} />
                  <span className={`flex-1 ${bottom}`} />
                </span>
                {SLOT_NAME[k]}
              </button>
            );
          })}
        </div>
        <p className="text-xs leading-normal text-muted">
          {busyMode
            ? "안 되는 때만 칠해요. 안 칠한 날은 모두 종일 가능으로 들어가요."
            : "되는 때를 칠해요. 같은 시간대로 한 번 더 누르면 지워져요."}
        </p>
      </section>

      <MonthGrid
        start={m.startDate}
        end={m.endDate}
        aside={
          <span className="text-xs text-muted">
            {busyMode ? "안 되는 날" : "칠한 날"} <b className="text-ink">{count}일</b> ·{" "}
            <span className={`font-extrabold ${dirty ? "text-[#C2410C]" : ""}`}>{dirty ? "저장 안 됨" : "저장됨"}</span>
          </span>
        }
        footer={
          <div className="flex justify-center gap-3 pt-0.5 text-xs text-muted">
            <span>위쪽 반 = 오전</span>
            <span>아래쪽 반 = 오후</span>
            <span className="inline-flex items-center gap-1">
              <span className="hatch h-2.5 w-3 rounded-[3px]" />안 됨
            </span>
          </div>
        }
        renderDay={(date) => {
          const painted = marks[date] ?? null;
          const ok = busyMode ? availableFromBusy(painted) : painted;
          const top = covers(ok, "am") ? "bg-am" : busyMode ? "hatch" : "";
          const bottom = covers(ok, "pm") ? "bg-pm" : busyMode ? "hatch" : "";
          const past = date < today;
          return (
            <button
              onClick={() => paint(date)}
              disabled={past}
              aria-label={`${dateLabel(date)}요일, ${ok ? `${SLOT_NAME[ok]} 됨` : "안 됨"}`}
              className="relative flex h-11 w-full items-center justify-center overflow-hidden rounded-[14px] bg-white shadow-[inset_0_0_0_1px_var(--color-line)] disabled:opacity-40"
            >
              <span className={`absolute inset-x-0 top-0 h-1/2 ${top}`} />
              <span className={`absolute inset-x-0 bottom-0 h-1/2 ${bottom}`} />
              <span className={`relative font-display text-[15px] ${dayNumberColor(date)}`}>
                {Number(date.slice(8))}
              </span>
            </button>
          );
        }}
      />

      {saveError && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {saveError}
        </p>
      )}
      <div className="mt-auto flex gap-2">
        <button onClick={fillAll} className="h-[52px] flex-1 rounded-2xl bg-white text-sm font-extrabold">
          {busyMode ? "안 되는 날 모두 지우기" : `전부 ${FILL_NAME[brush]} 칠하기`}
        </button>
        <button
          onClick={save}
          disabled={!dirty || saving}
          className="h-[52px] flex-1 rounded-2xl bg-ink text-[15px] font-extrabold text-cream disabled:bg-peach disabled:text-deep"
        >
          {saving ? "저장하는 중…" : dirty ? "저장하기" : "저장됨"}
        </button>
      </div>

      {asking && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="unsaved-title"
            aria-describedby="unsaved-desc"
            className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
          >
            <h2 id="unsaved-title" className="font-display text-[21px]">
              저장하지 않았어요
            </h2>
            <p id="unsaved-desc" className="text-sm leading-relaxed text-[#6B4F3A]">
              지금 칠한 내용은 저장되지 않아요. {MODES.find(([k]) => k === asking)?.[1]}로 넘어가면 이 방식에서 바꾼
              내용은 사라져요.
            </p>
            <div className="mt-1.5 flex gap-2">
              <button
                autoFocus
                onClick={() => setAsking(null)}
                className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
              >
                취소
              </button>
              <button
                onClick={confirmSwitch}
                className="h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
