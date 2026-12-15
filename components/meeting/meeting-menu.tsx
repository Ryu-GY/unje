"use client";

import { useDismiss } from "@/lib/use-dismiss";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteMeetingAction, leaveMeetingAction } from "@/app/actions";
import type { MeetingView } from "@/lib/meeting-view";
import { EditMeetingDialog, RemovePeopleDialog } from "./host-dialogs";
import { useShareLink } from "./share-button";

/** 모임 화면 오른쪽 위 메뉴: 초대 링크, 나가기(참여자) / 모임 고치기·참여자 내보내기·모임 삭제(방장). */
export function MeetingMenu({ meeting, isHost }: { meeting: MeetingView; isHost: boolean }) {
  const { id: meetingId, name } = meeting;
  const [panel, setPanel] = useState<"edit" | "people" | null>(null);
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { share, copied } = useShareLink(meetingId, name);
  const box = useRef<HTMLDivElement>(null);
  useDismiss(open, () => setOpen(false));
  useDismiss(confirming, () => setConfirming(false));

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  function confirm() {
    setError(null);
    startTransition(async () => {
      const result = await (isHost ? deleteMeetingAction(meetingId) : leaveMeetingAction(meetingId));
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div ref={box} className="relative shrink-0">
      <button
        aria-label="모임 메뉴"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex size-11 items-center justify-center rounded-[14px] bg-white"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      {copied && (
        <span className="absolute top-12 right-0 z-20 rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-cream">
          링크를 복사했어요
        </span>
      )}

      {open && (
        <div
          role="menu"
          className="absolute top-12 right-0 z-20 flex w-56 flex-col overflow-hidden rounded-2xl bg-white py-1 shadow-[0_8px_24px_rgba(59,42,26,0.18)]"
        >
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              share();
            }}
            className="px-4 py-3 text-left text-sm font-semibold hover:bg-soft"
          >
            초대 링크 보내기
          </button>
          {isHost &&
            ([
              ["edit", "모임 이름·기간 고치기"],
              ["people", "참여자 내보내기"],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  setPanel(key);
                }}
                className="px-4 py-3 text-left text-sm font-semibold hover:bg-soft"
              >
                {label}
              </button>
            ))}
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              setConfirming(true);
            }}
            className="px-4 py-3 text-left text-sm font-semibold text-[#C2410C] hover:bg-soft"
          >
            {isHost ? "모임 삭제" : "모임 나가기"}
          </button>
        </div>
      )}

      {panel === "edit" && <EditMeetingDialog meeting={meeting} onClose={() => setPanel(null)} />}
      {panel === "people" && <RemovePeopleDialog meeting={meeting} onClose={() => setPanel(null)} />}

      {confirming && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="menu-confirm-title"
            className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
          >
            <h2 id="menu-confirm-title" className="font-display text-[21px]">
              {isHost ? "모임을 지울까요?" : "모임에서 나갈까요?"}
            </h2>
            <p className="text-sm leading-relaxed text-[#6B4F3A]">
              {isHost
                ? "모두의 일정과 투표까지 함께 지워져요. 되돌릴 수 없어요."
                : "내 일정과 투표가 지워져요. 링크로 다시 들어올 수는 있어요."}
            </p>
            {error && (
              <p role="alert" className="text-sm font-semibold text-[#C2410C]">
                {error}
              </p>
            )}
            <div className="mt-1.5 flex gap-2">
              <button
                autoFocus
                disabled={pending}
                onClick={() => setConfirming(false)}
                className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
              >
                취소
              </button>
              <button
                disabled={pending}
                onClick={confirm}
                className="h-12 flex-1 rounded-[14px] bg-[#C2410C] text-[15px] font-extrabold text-white disabled:opacity-60"
              >
                {pending ? "처리 중…" : isHost ? "지우기" : "나가기"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
