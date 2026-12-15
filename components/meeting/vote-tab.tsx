"use client";

import { useDismiss } from "@/lib/use-dismiss";
import { useState } from "react";
import { pickWinner } from "@/lib/confirm";

const SLOT_RANK = { all_day: 0, am: 1, pm: 2 } as const;
import { OpenPollForm, type OpenPollInput } from "./open-poll-form";
import { todaySeoul } from "@/lib/dates";
import { dateLabel, SLOT_NAME, type MeetingView } from "@/lib/meeting-view";

// 흰 바탕에서도 또렷하게(명암 4.5 이상) 칠 색보다 한 단계 진하게
const SLOT_COLOR = { all_day: "text-sun", am: "text-[#8A5A00]", pm: "text-[#B4410C]" } as const;

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function VoteTab({
  meeting: m,
  isHost,
  demo,
  viewAsHost,
  onViewAsHost,
  onToggleVote,
  onClose,
  onChangeConfirmed,
  onReopen,
  onOpenPoll,
}: {
  meeting: MeetingView;
  isHost: boolean;
  demo: boolean;
  viewAsHost: boolean;
  onViewAsHost: (v: boolean) => void;
  onToggleVote: (optionId: string) => void;
  onClose: () => void;
  onChangeConfirmed: (optionId: string) => void;
  onReopen: () => void;
  onOpenPoll: (input: OpenPollInput) => Promise<string | null>;
}) {
  const { poll, people } = m;
  const [opening, setOpening] = useState(false);
  const [askClose, setAskClose] = useState(false);
  useDismiss(askClose, () => setAskClose(false));
  // 정해진 날짜를 바꾸려는 후보. 한 번 더 확인받는다.
  const [askChange, setAskChange] = useState<{ id: string; date: string; slot: keyof typeof SLOT_NAME } | null>(null);
  useDismiss(askChange !== null, () => setAskChange(null));
  const anyInput = people.some((p) => p.inputDone);
  // 혼자이거나 아직 아무도 일정을 안 넣었으면 투표 양식 대신 할 일을 알려 준다
  if (isHost && !poll && (people.length < 2 || !anyInput)) {
    return (
      <section className="flex flex-col gap-1.5 rounded-3xl bg-white px-4 py-6 text-center">
        <p className="font-display text-lg">투표는 일정이 모인 뒤에 열어요</p>
        <p className="text-sm leading-relaxed text-muted">
          {people.length < 2
            ? "먼저 친구들을 초대하고, 각자 되는 날을 칠하게 해 주세요."
            : "아직 아무도 일정을 안 넣었어요. 내 일정부터 칠해 보세요."}
          <br />
          겹치는 날이 생기면 여기서 후보로 골라 투표를 열 수 있어요.
        </p>
      </section>
    );
  }
  if (isHost && (!poll || opening)) {
    return (
      <OpenPollForm
        meeting={m}
        onOpen={async (input) => {
          const error = await onOpenPoll(input);
          if (!error) setOpening(false);
          return error;
        }}
        onCancel={poll ? () => setOpening(false) : undefined}
      />
    );
  }
  if (!poll) {
    return (
      <p className="rounded-3xl bg-white px-4 py-6 text-center text-sm leading-relaxed text-muted">
        아직 투표가 열리지 않았어요.
        <br />
        방장이 후보 날짜와 마감일을 정하면 여기서 투표할 수 있어요.
      </p>
    );
  }
  const open = poll.status === "open";
  const n = people.length;
  const counts = poll.options.map((o) => ({ id: o.id, date: o.date, slot: o.slot, votes: o.voters.length }));
  const leader = pickWinner(counts);
  const voted = new Set(poll.options.flatMap((o) => o.voters));
  const win = poll.confirmed ? poll.options.find((o) => o.id === poll.confirmed!.optionId) : undefined;
  const left = daysBetween(todaySeoul(), poll.deadline);
  const [, dm, dd] = poll.deadline.split("-").map(Number);

  return (
    <>
      {demo && (
        <div className="flex items-center gap-2 px-1 text-xs text-muted">
          <span>데모 미리 보기</span>
          {[false, true].map((host) => (
            <button
              key={String(host)}
              onClick={() => onViewAsHost(host)}
              aria-pressed={viewAsHost === host}
              className={`h-10 rounded-full px-3.5 text-xs font-extrabold ${
                viewAsHost === host ? "bg-ink text-cream" : "bg-white text-ink"
              }`}
            >
              {host ? "방장" : "참여자"}
            </button>
          ))}
        </div>
      )}

      {open ? (
        <section className="flex flex-col gap-2 rounded-3xl bg-white px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="shrink-0 rounded-full bg-peach px-2.5 py-[3px] text-xs font-extrabold whitespace-nowrap text-deep">
              투표 중
            </span>
            <span className="text-[13px] font-extrabold">
              {dm}월 {dd}일 밤 12시에 마감
            </span>
            <span className="ml-auto font-display text-base whitespace-nowrap text-[#C2410C]">
              {left > 0 ? `D-${left}` : left === 0 ? "오늘 마감" : "마감 지남"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="flex flex-wrap gap-y-1" aria-hidden="true">
              {people.map((p) => (
                <span
                  key={p.id}
                  title={p.name}
                  className="-mr-[5px] inline-flex size-6 items-center justify-center rounded-full text-xs font-extrabold shadow-[0_0_0_2px_#fff]"
                  style={voted.has(p.id) ? { background: p.color, color: "#fff" } : { background: "#EFE3D6", color: "#3b2a1a" }}
                >
                  {p.name.charAt(0)}
                </span>
              ))}
            </span>
            <span className="ml-1.5 text-xs whitespace-nowrap text-muted">
              {voted.size === n ? "모두 투표했어요" : `${n - voted.size}명이 아직 안 골랐어요`}
            </span>
          </div>
          <p className="text-xs leading-normal text-muted">
            되는 날을 여러 개 골라도 돼요. 마감되면 가장 많이 고른 날로 정해져요.
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-1.5 rounded-3xl bg-ink p-4 text-cream" aria-live="polite">
          <span className="text-xs font-extrabold text-am">
            {!win ? "투표가 끝났어요" : poll.confirmed?.changed ? "방장이 날짜를 바꿨어요" : "투표로 정해졌어요"}
          </span>
          <span className="font-display text-[26px] leading-tight">
            {win ? `${dateLabel(win.date)} ${SLOT_NAME[win.slot]}` : "정해진 날이 없어요"}
          </span>
          <span className="text-[13px] text-line">
            {win ? `투표 ${win.voters.length}표 · 잊지 않게 일정에 적어 두세요` : "아무도 투표하지 않아서 날짜를 정하지 못했어요."}
          </span>
        </section>
      )}

      {poll.options.length === 0 ? (
        <p className="rounded-3xl bg-white px-4 py-5 text-center text-sm text-muted">
          아직 후보가 없어요. 달력에서 날짜를 눌러 후보에 넣어 보세요.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...poll.options].sort((a, b) => a.date.localeCompare(b.date) || SLOT_RANK[a.slot] - SLOT_RANK[b.slot]).map((o) => {
            const on = open ? o.voters.includes(m.meId) : win?.id === o.id;
            const saving = o.id.startsWith("tmp-");
            const clickable = !saving && (open || isHost);
            return (
              <li key={o.id}>
                <button
                  onClick={() => {
                    if (open) onToggleVote(o.id);
                    else if (isHost && win?.id !== o.id) setAskChange({ id: o.id, date: o.date, slot: o.slot });
                  }}
                  disabled={!clickable}
                  aria-pressed={on}
                  className={`flex w-full items-center gap-3 rounded-[20px] px-3.5 py-3 text-left disabled:cursor-default ${
                    on
                      ? "bg-[#FFF1E6] shadow-[inset_0_0_0_2px_var(--color-ring)]"
                      : "bg-white shadow-[inset_0_0_0_1px_var(--color-line)]"
                  }`}
                >
                  <span
                    className={`flex size-[26px] shrink-0 items-center justify-center ${open ? "rounded-[9px]" : "rounded-full"} ${
                      on ? "bg-allday" : "bg-white shadow-[inset_0_0_0_2px_#E3D3C2]"
                    }`}
                    aria-hidden="true"
                  >
                    {on && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="flex flex-wrap items-baseline gap-x-1.5">
                      <span className="font-display text-lg whitespace-nowrap">{dateLabel(o.date)}</span>
                      <span className={`text-xs font-extrabold whitespace-nowrap ${SLOT_COLOR[o.slot]}`}>{SLOT_NAME[o.slot]}</span>
                      {open && leader?.id === o.id && (
                        <span className="ml-auto rounded-full bg-peach px-2 py-0.5 text-xs font-extrabold whitespace-nowrap text-deep">
                          1등
                        </span>
                      )}
                    </span>
                    <span className="flex h-2 overflow-hidden rounded bg-track" aria-hidden="true">
                      <span
                        className={`rounded ${on ? "bg-allday" : "bg-am"}`}
                        style={{ width: `${(o.voters.length / n) * 100}%` }}
                      />
                    </span>
                    <span className="text-xs text-muted">
                      {o.voters.length
                        ? o.voters.map((id) => people.find((p) => p.id === id)?.name).join(" · ")
                        : "아직 아무도 안 골랐어요"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-1.5">
        {open && isHost && (
          <button onClick={() => setAskClose(true)} className="h-[52px] rounded-2xl bg-ink text-[15px] font-extrabold text-cream">
            지금 마감하고 날짜 정하기
          </button>
        )}
        {askClose && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="close-poll-title"
              className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
            >
              <h2 id="close-poll-title" className="font-display text-[21px]">
                지금 마감할까요?
              </h2>
              <p className="text-sm leading-relaxed text-[#6B4F3A]">
                {leader
                  ? `지금 1등인 ${dateLabel(leader.date)} ${SLOT_NAME[leader.slot]}로 정해져요.`
                  : "아직 아무도 고르지 않아서 날짜를 정하지 못하고 끝나요."}{" "}
                마감하면 더 이상 투표할 수 없어요.
              </p>
              <div className="mt-1.5 flex gap-2">
                <button
                  autoFocus
                  onClick={() => setAskClose(false)}
                  className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    setAskClose(false);
                    onClose();
                  }}
                  className="h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
                >
                  마감하기
                </button>
              </div>
            </div>
          </div>
        )}
        {askChange && (
          <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6">
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="change-date-title"
              className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
            >
              <h2 id="change-date-title" className="font-display text-[21px]">
                약속 날짜를 바꿀까요?
              </h2>
              <p className="text-sm leading-relaxed text-[#6B4F3A]">
                {dateLabel(askChange.date)} {SLOT_NAME[askChange.slot]}로 바뀌고, 모두에게 “변경됨”으로 보여요.
              </p>
              <div className="mt-1.5 flex gap-2">
                <button
                  autoFocus
                  onClick={() => setAskChange(null)}
                  className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    const id = askChange.id;
                    setAskChange(null);
                    onChangeConfirmed(id);
                  }}
                  className="h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
                >
                  바꾸기
                </button>
              </div>
            </div>
          </div>
        )}
        {open && !isHost && (
          <p className="text-center text-xs text-muted">고른 건 바로 저장돼요. 마감 전까지 언제든 바꿀 수 있어요.</p>
        )}
        {!open && isHost && (
          <p className="text-center text-xs text-muted">다른 후보를 누르면 그 날로 바꿀 수 있어요. 바꾸면 “변경됨”으로 보여요.</p>
        )}
        {!open && isHost && !demo && (
          <button onClick={() => setOpening(true)} className="h-[52px] rounded-2xl bg-white text-[15px] font-extrabold">
            새 투표 열기
          </button>
        )}
        {!open && demo && (
          <button onClick={onReopen} className="h-[52px] rounded-2xl bg-white text-[15px] font-extrabold">
            투표 다시 열기 (데모)
          </button>
        )}
      </div>
    </>
  );
}
