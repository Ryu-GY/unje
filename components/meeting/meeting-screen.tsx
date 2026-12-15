"use client";

import { releaseDismissEntry, useDismiss } from "@/lib/use-dismiss";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  addPollOptionAction,
  changeConfirmedAction,
  closePollAction,
  openPollAction,
  saveAvailabilityAction,
  setVoteAction,
} from "@/app/actions";
import type { Slot } from "@/lib/availability";
import { pickWinner } from "@/lib/confirm";
import { dateLabel, SLOT_NAME, type MeetingView } from "@/lib/meeting-view";
import { CalendarTab } from "./calendar-tab";
import { MyScheduleTab } from "./my-schedule-tab";
import { MeetingMenu } from "./meeting-menu";
import type { OpenPollInput } from "./open-poll-form";
import { ShareButton } from "./share-button";
import { VoteTab } from "./vote-tab";

type Tab = "calendar" | "mine" | "vote";
const TABS: [Tab, string][] = [
  ["calendar", "달력"],
  ["mine", "내 일정"],
  ["vote", "투표"],
];

/** 새로 받는 주기. 다른 참여자가 바꾼 내용이 이 안에 보인다 (F-04). */
const REFRESH_MS = 5000;

/**
 * 모임 화면. 바꾼 내용은 화면에 먼저 보이고(낙관적 반영) 서버에 저장한다.
 * 실패하면 이유를 보여 주고 서버 데이터로 되돌린다. 화면이 보이는 동안 5초마다 서버에서 다시 받는다.
 * 예시 모임(demo)은 서버 없이 화면 안에서만 바뀐다.
 */
export function MeetingScreen({
  initial,
  demo = false,
  justCreated = false,
  initialTab = "calendar",
}: {
  initial: MeetingView;
  demo?: boolean;
  justCreated?: boolean;
  initialTab?: Tab;
}) {
  const router = useRouter();
  const [m, setM] = useState(initial);
  // 서버에서 새 데이터가 오면 화면에 반영한다 (렌더 중에 이전 값과 비교하는 방식)
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setM(initial);
  }

  useEffect(() => {
    if (demo) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, REFRESH_MS);
    return () => clearInterval(id);
  }, [demo, router]);
  const [tab, setTab] = useState<Tab>(initialTab);
  const [selected, setSelected] = useState<string | null>(null);
  const [viewAsHost, setViewAsHost] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [mineDirty, setMineDirty] = useState(false);
  const [askTab, setAskTab] = useState<Tab | "home" | null>(null);
  useDismiss(askTab !== null, () => setAskTab(null));
  // 칠하고 저장 안 했을 때 휴대폰 뒤로가기를 누르면 바로 나가지 않고 확인 창을 띄운다.
  useDismiss(tab === "mine" && mineDirty && askTab === null, () => setAskTab("home"), { esc: false });

  // 저장 안 한 채로 새로고침하거나 창을 닫으면 브라우저가 묻게 한다
  useEffect(() => {
    if (!mineDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [mineDirty]);

  // 내 일정에 저장 안 한 내용이 있으면 다른 탭으로 가기 전에 묻는다
  function pickTab(next: Tab) {
    if (next === tab) return;
    if (tab === "mine" && mineDirty) setAskTab(next);
    else setTab(next);
  }

  /** 화면에 먼저 반영하고 서버에 보낸다. 실패하면 오류를 띄우고 서버 데이터로 되돌린다. */
  async function run(optimistic: (cur: MeetingView) => MeetingView, send: () => Promise<{ error: string } | undefined>) {
    setActionError(null);
    setM(optimistic);
    if (demo) return;
    const result = await send();
    if (result?.error) setActionError(result.error);
    router.refresh();
  }
  const isHost = demo ? viewAsHost : m.meId === m.hostId;

  async function saveMine(map: Record<string, Slot>): Promise<string | null> {
    if (!demo) {
      const result = await saveAvailabilityAction(m.id, map);
      if (result?.error) return result.error;
    }
    setM((cur) => ({
      ...cur,
      availability: { ...cur.availability, [cur.meId]: map },
      people: cur.people.map((p) => (p.id === cur.meId ? { ...p, inputDone: true } : p)),
    }));
    if (!demo) router.refresh();
    return null;
  }

  function toggleVote(optionId: string) {
    // 서버에 아직 저장 중인 후보는 잠깐 기다린다
    if (optionId.startsWith("tmp-")) return;
    const on = !m.poll?.options.find((o) => o.id === optionId)?.voters.includes(m.meId);
    run((cur) => !cur.poll ? cur : ({
      ...cur,
      poll: {
        ...cur.poll,
        options: cur.poll.options.map((o) =>
          o.id !== optionId
            ? o
            : {
                ...o,
                voters: o.voters.includes(cur.meId)
                  ? o.voters.filter((v) => v !== cur.meId)
                  : [cur.meId, ...o.voters],
              },
        ),
      },
    }), () => setVoteAction(m.id, optionId, on));
  }

  async function addOption(date: string, slot: Slot) {
    const tmp = `tmp-${Date.now()}`;
    setActionError(null);
    setM((cur) =>
      !cur.poll ? cur : { ...cur, poll: { ...cur.poll, options: [...cur.poll.options, { id: tmp, date, slot, voters: [] }] } },
    );
    setTab("vote");
    const swap = (id: string) =>
      setM((cur) =>
        !cur.poll ? cur : { ...cur, poll: { ...cur.poll, options: cur.poll.options.map((o) => (o.id === tmp ? { ...o, id } : o)) } },
      );
    if (demo) return swap(`o${Date.now()}`);
    const result = await addPollOptionAction(m.id, date, slot);
    if ("error" in result) setActionError(result.error);
    else swap(result.id);
    router.refresh();
  }

  function closePoll() {
    run((cur) => {
      if (!cur.poll) return cur;
      const win = pickWinner(
        cur.poll.options.map((o) => ({ id: o.id, date: o.date, slot: o.slot, votes: o.voters.length })),
      );
      return {
        ...cur,
        poll: {
          ...cur.poll,
          status: win ? "confirmed" : "closed",
          confirmed: win ? { optionId: win.id, changed: false } : null,
        },
      };
    }, () => closePollAction(m.id));
  }

  function changeConfirmed(optionId: string) {
    run((cur) => {
      if (!cur.poll) return cur;
      const auto = pickWinner(
        cur.poll.options.map((o) => ({ id: o.id, date: o.date, slot: o.slot, votes: o.voters.length })),
      );
      return {
        ...cur,
        poll: { ...cur.poll, status: "confirmed", confirmed: { optionId, changed: optionId !== auto?.id } },
      };
    }, () => changeConfirmedAction(m.id, optionId));
  }

  async function openPoll(input: OpenPollInput): Promise<string | null> {
    if (!demo) {
      const result = await openPollAction(m.id, input);
      if (result?.error) return result.error;
    }
    setM((cur) => ({
      ...cur,
      poll: {
        status: "open",
        deadline: input.deadline,
        options: input.options.map((o, i) => ({ id: `new${i}`, ...o, voters: [] })),
        confirmed: null,
      },
    }));
    if (!demo) router.refresh();
    return null;
  }

  function reopen() {
    setM((cur) => (!cur.poll ? cur : { ...cur, poll: { ...cur.poll, status: "open", confirmed: null } }));
  }

  const confirmed = m.poll?.confirmed
    ? m.poll.options.find((o) => o.id === m.poll!.confirmed!.optionId)
    : undefined;

  const [sy, sm, sd] = m.startDate.split("-").map(Number);
  const [ey, em, ed] = m.endDate.split("-").map(Number);
  const rangeStart = `${sy}년 ${sm}월 ${sd}일`;
  const rangeEnd = `${ey !== sy ? `${ey}년 ` : ""}${em}월 ${ed}일`;

  return (
    <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-2.5 px-[18px] pt-[18px] pb-5">
      <header className="flex items-start gap-2.5">
        <Link
          href="/"
          aria-label="뒤로"
          onClick={(e) => {
            if (tab === "mine" && mineDirty) {
              e.preventDefault();
              setAskTab("home");
            }
          }}
          className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[26px] leading-tight">{m.name}</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {/* 좁은 화면에서도 숫자와 단위가 갈라지지 않게 덩어리째 줄바꿈 */}
            <span className="whitespace-nowrap">{rangeStart} ~</span>{" "}
            <span className="whitespace-nowrap">{rangeEnd}</span>{" "}
            <span className="whitespace-nowrap">· {m.people.length}명 참여</span>
          </p>
        </div>
        {!demo && <MeetingMenu meeting={m} isHost={m.meId === m.hostId} />}
      </header>

      {confirmed && (
        <section className="flex items-center gap-3 rounded-3xl bg-ink px-4 py-3 text-cream">
          <span className="text-xs font-extrabold text-am">약속 날짜</span>
          <span className="font-display text-lg">
            {dateLabel(confirmed.date)} {SLOT_NAME[confirmed.slot]}
          </span>
          {m.poll?.confirmed?.changed && (
            <span className="ml-auto rounded-full bg-am px-2 py-0.5 text-xs font-extrabold text-ink">변경됨</span>
          )}
        </section>
      )}

      {actionError && (
        <p role="alert" className="rounded-2xl bg-[#FFE4D6] px-3 py-2 text-sm font-semibold text-[#C2410C]">
          {actionError}
        </p>
      )}

      {!demo && m.people.length === 1 && !confirmed && (
        <section className="flex flex-col gap-2 rounded-3xl bg-peach p-4">
          <p className="font-display text-lg">{justCreated ? "모임을 만들었어요!" : "아직 나 혼자예요"}</p>
          {justCreated && (
            <p className="text-sm text-[#6B4F3A]">친구들에게 링크를 보내면 카카오로 로그인하고 바로 들어와요.</p>
          )}
          <ShareButton meetingId={m.id} name={m.name} />
        </section>
      )}

      {tab === "calendar" && m.people.length > 1 && (
        <ul className="-mr-[18px] flex gap-1 overflow-x-auto pr-[18px]" aria-label="참여자">
          {m.people.map((p) => (
            <li
              key={p.id}
              className={`inline-flex shrink-0 items-center gap-[5px] rounded-full py-1 pr-[9px] pl-1 text-xs font-semibold ${
                p.inputDone ? "bg-white" : "bg-transparent text-muted shadow-[inset_0_0_0_1px_var(--color-line)]"
              }`}
            >
              <span
                className="inline-flex size-[22px] items-center justify-center rounded-full text-xs text-white"
                style={{ background: p.color }}
              >
                {p.name.charAt(0)}
              </span>
              {p.name}
              {!p.inputDone && <span className="font-normal">· 아직</span>}
            </li>
          ))}
        </ul>
      )}

      <div role="tablist" className="flex gap-1 rounded-2xl bg-sand p-1">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => pickTab(key)}
            className={`h-11 flex-1 rounded-xl text-sm ${
              tab === key ? "bg-white font-extrabold text-ink" : "font-semibold text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "calendar" && (
        <CalendarTab
          meeting={m}
          selected={selected}
          onSelect={setSelected}
          onAddOption={addOption}
          isHost={isHost}
        />
      )}
      {tab === "mine" && (
        <MyScheduleTab
          meeting={m}
          saved={m.availability[m.meId] ?? {}}
          onSave={saveMine}
          onDirtyChange={setMineDirty}
        />
      )}
      {tab === "vote" && (
        <VoteTab
          meeting={m}
          isHost={isHost}
          demo={demo}
          viewAsHost={viewAsHost}
          onViewAsHost={setViewAsHost}
          onToggleVote={toggleVote}
          onClose={closePoll}
          onChangeConfirmed={changeConfirmed}
          onReopen={reopen}
          onOpenPoll={openPoll}
        />
      )}
      {askTab && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(59,42,26,0.42)] p-6">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-mine-title"
            className="flex w-full max-w-[360px] flex-col gap-2.5 rounded-3xl bg-white px-5 pt-[22px] pb-4 shadow-[0_12px_32px_rgba(59,42,26,0.25)]"
          >
            <h2 id="leave-mine-title" className="font-display text-[21px]">
              저장하지 않았어요
            </h2>
            <p className="text-sm leading-relaxed text-[#6B4F3A]">
              내 일정에 칠한 내용이 아직 저장되지 않았어요. 이대로 나가면 칠한 내용은 사라져요.
            </p>
            <div className="mt-1.5 flex gap-2">
              <button
                autoFocus
                onClick={() => setAskTab(null)}
                className="h-12 flex-1 rounded-[14px] bg-soft text-[15px] font-extrabold"
              >
                계속 칠하기
              </button>
              <button
                onClick={() => {
                  setMineDirty(false);
                  setAskTab(null);
                  if (askTab === "home") {
                    releaseDismissEntry();
                    router.replace("/");
                  }
                  else setTab(askTab);
                }}
                className="h-12 flex-1 rounded-[14px] bg-ink text-[15px] font-extrabold text-cream"
              >
                저장 안 하고 나가기
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
