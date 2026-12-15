"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { removeParticipantAction, updateMeetingAction } from "@/app/actions";
import { addDays } from "@/lib/dates";
import { MAX_DAYS, NAME_MAX } from "@/lib/meeting-rules";
import type { MeetingView } from "@/lib/meeting-view";
import { useDismiss } from "@/lib/use-dismiss";

function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useDismiss(true, onClose);
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[85vh] w-full max-w-[380px] flex-col gap-3 overflow-y-auto rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
      >
        <h2 className="font-display text-[21px]">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const input =
  "h-12 min-w-0 rounded-xl bg-soft px-3 text-base font-normal outline-none focus:ring-2 focus:ring-ring";

/** 모임 이름·기간 고치기 (방장). */
export function EditMeetingDialog({
  meeting: m,
  onClose,
}: {
  meeting: MeetingView;
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(m.name);
  const [start, setStart] = useState(m.startDate);
  const [end, setEnd] = useState(m.endDate);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const pollOpen = m.poll?.status === "open";

  function save() {
    setError(null);
    startTransition(async () => {
      const r = await updateMeetingAction(m.id, {
        name,
        startDate: start,
        endDate: end,
      });
      if (r?.error) return setError(r.error);
      router.refresh();
      onClose();
    });
  }

  return (
    <Dialog title="모임 고치기" onClose={onClose}>
      <label className="flex flex-col gap-1 text-sm font-semibold">
        모임 이름
        <input
          value={name}
          maxLength={NAME_MAX}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          className={input}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          시작일
          <input
            type="date"
            value={start}
            disabled={pollOpen}
            onChange={(e) => {
              if (!e.target.value) return;
              setStart(e.target.value);
              setError(null);
            }}
            className={`${input} disabled:opacity-50`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          종료일
          <input
            type="date"
            value={end}
            min={start}
            max={addDays(start, MAX_DAYS - 1)}
            disabled={pollOpen}
            onChange={(e) => {
              if (!e.target.value) return;
              setEnd(e.target.value);
              setError(null);
            }}
            className={`${input} disabled:opacity-50`}
          />
        </label>
      </div>
      <p className="text-xs leading-relaxed text-muted">
        {pollOpen
          ? "투표가 진행 중이라 기간은 바꿀 수 없어요. 이름만 고칠 수 있어요."
          : "기간을 줄이면 밖으로 나간 날의 일정은 숨겨져요. 다시 넓히면 돌아와요."}
      </p>
      {error && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={onClose}
          className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
        >
          취소
        </button>
        <button
          onClick={save}
          disabled={pending}
          className="h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-extrabold text-cream disabled:opacity-60"
        >
          {pending ? "저장하는 중…" : "저장"}
        </button>
      </div>
    </Dialog>
  );
}

/** 참여자 내보내기 (방장). 한 사람씩, 한 번 더 확인을 받는다. */
export function RemovePeopleDialog({
  meeting: m,
  onClose,
}: {
  meeting: MeetingView;
  onClose: () => void;
}) {
  const router = useRouter();
  const [target, setTarget] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const others = m.people.filter((p) => p.id !== m.hostId);
  const who = others.find((p) => p.id === target);

  function remove() {
    if (!target) return;
    setError(null);
    startTransition(async () => {
      const r = await removeParticipantAction(m.id, target);
      if (r?.error) return setError(r.error);
      setTarget(null);
      router.refresh();
    });
  }

  return (
    <Dialog title="참여자 내보내기" onClose={onClose}>
      {others.length === 0 ? (
        <p className="text-sm text-muted">아직 다른 참여자가 없어요.</p>
      ) : who ? (
        <p className="text-sm leading-relaxed text-[#6B4F3A]">
          <b className="text-ink">{who.name}</b> 님을 내보낼까요? 이 사람의
          일정과 투표가 지워져요. 링크로 다시 들어올 수는 있어요.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {others.map((p) => (
            <li
              key={p.id}
              className="flex items-center gap-2 rounded-2xl bg-soft px-3 py-2"
            >
              <span
                className="inline-flex size-6 items-center justify-center rounded-full text-xs text-white"
                style={{ background: p.color }}
              >
                {p.name.charAt(0)}
              </span>
              <span className="flex-1 text-sm font-semibold">{p.name}</span>
              <button
                onClick={() => setTarget(p.id)}
                className="h-8 rounded-[10px] bg-white px-3 text-xs font-extrabold text-[#C2410C]"
              >
                내보내기
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-[#C2410C]">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          onClick={() => (who ? setTarget(null) : onClose())}
          className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
        >
          {who ? "취소" : "닫기"}
        </button>
        {who && (
          <button
            onClick={remove}
            disabled={pending}
            className="h-12 flex-1 rounded-[14px] bg-[#C2410C] text-[15px] font-extrabold text-white disabled:opacity-60"
          >
            {pending ? "처리 중…" : "내보내기"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
