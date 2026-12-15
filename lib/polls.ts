import "server-only";
import { and, eq, inArray, lte, sql } from "drizzle-orm";
import type { Slot } from "./availability";
import { pickWinner } from "./confirm";
import { todaySeoul } from "./dates";
import { getDb } from "./db";
import { meetings, participants, pollOptions, polls, votes } from "./db/schema";
import { checkOpenPoll, deadlineAt, MAX_OPTIONS } from "./poll-rules";

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });

/** 모임과 내 참여자 id. 참여자가 아니면 null. */
async function membership(meetingId: string, userId: string) {
  const db = getDb();
  const [row] = await db
    .select({
      pid: participants.id,
      host: meetings.hostUserId,
      start: meetings.startDate,
      end: meetings.endDate,
    })
    .from(participants)
    .innerJoin(meetings, eq(participants.meetingId, meetings.id))
    .where(and(eq(participants.meetingId, meetingId), eq(participants.userId, userId)))
    .limit(1);
  return row ? { ...row, isHost: row.host === userId } : null;
}

async function openPollOf(meetingId: string) {
  const db = getDb();
  const [p] = await db
    .select()
    .from(polls)
    .where(and(eq(polls.meetingId, meetingId), eq(polls.status, "open")))
    .limit(1);
  return p ?? null;
}

/** 표를 세어 확정하거나(표가 있으면) 확정 없이 닫는다. 이미 닫혔으면 아무것도 안 한다. */
async function finalizePoll(pollId: string, meetingId: string) {
  const db = getDb();
  // 동시에 두 번 불려도 한 번만 처리되도록, 열린 상태일 때만 닫는다
  const closed = await db
    .update(polls)
    .set({ status: "closed", closedAt: new Date() })
    .where(and(eq(polls.id, pollId), eq(polls.status, "open")))
    .returning({ id: polls.id });
  if (closed.length === 0) return;

  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, pollId));
  const counts = options.length
    ? await db
        .select({ optionId: votes.optionId, n: sql<number>`count(*)::int` })
        .from(votes)
        .where(inArray(votes.optionId, options.map((o) => o.id)))
        .groupBy(votes.optionId)
    : [];
  const win = pickWinner(
    options.map((o) => ({
      id: o.id,
      date: o.date,
      slot: o.slot as Slot,
      votes: counts.find((c) => c.optionId === o.id)?.n ?? 0,
    })),
  );
  if (!win) return;
  await db.batch([
    db.update(polls).set({ status: "confirmed" }).where(eq(polls.id, pollId)),
    db
      .update(meetings)
      .set({ confirmedDate: win.date, confirmedSlot: win.slot, confirmedChanged: false })
      .where(eq(meetings.id, meetingId)),
  ]);
}

/** 마감이 지난 열린 투표를 확정한다. meetingId를 주면 그 모임만 (모임 화면을 열 때), 없으면 전부 (크론). */
export async function finalizeDuePolls(meetingId?: string) {
  const db = getDb();
  const due = await db
    .select({ id: polls.id, meetingId: polls.meetingId })
    .from(polls)
    .where(
      and(
        eq(polls.status, "open"),
        lte(polls.deadline, new Date()),
        meetingId ? eq(polls.meetingId, meetingId) : undefined,
      ),
    );
  for (const p of due) await finalizePoll(p.id, p.meetingId);
  return due.length;
}

/** 투표 열기 (F-07). 방장만, 모임당 열린 투표는 하나. */
export async function openPoll(
  meetingId: string,
  userId: string,
  input: { options: { date: string; slot: Slot }[]; deadline: string },
): Promise<Result> {
  const me = await membership(meetingId, userId);
  if (!me) return fail("이 모임의 참여자가 아니에요.");
  if (!me.isHost) return fail("투표는 방장만 열 수 있어요.");
  const error = checkOpenPoll(input, { startDate: me.start, endDate: me.end }, todaySeoul());
  if (error) return fail(error);
  if (await openPollOf(meetingId)) return fail("이미 진행 중인 투표가 있어요.");

  const db = getDb();
  const pollId = crypto.randomUUID();
  await db.batch([
    db.insert(polls).values({ id: pollId, meetingId, deadline: deadlineAt(input.deadline) }),
    db.insert(pollOptions).values(input.options.map((o) => ({ pollId, date: o.date, slot: o.slot }))),
    // 새 투표를 열면 이전 확정은 내린다
    db
      .update(meetings)
      .set({ confirmedDate: null, confirmedSlot: null, confirmedChanged: false })
      .where(eq(meetings.id, meetingId)),
  ]);
  return { ok: true };
}

/** 진행 중인 투표에 후보 추가 (F-06 날짜 상세에서). 방장만. */
export async function addPollOption(
  meetingId: string,
  userId: string,
  date: string,
  slot: Slot,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const me = await membership(meetingId, userId);
  if (!me?.isHost) return fail("후보는 방장만 넣을 수 있어요.");
  if (date < me.start || date > me.end) return fail("모임 기간 밖의 날짜예요.");
  const poll = await openPollOf(meetingId);
  if (!poll) return fail("진행 중인 투표가 없어요.");
  const db = getDb();
  const existing = await db.select().from(pollOptions).where(eq(pollOptions.pollId, poll.id));
  if (existing.length >= MAX_OPTIONS) return fail(`후보는 ${MAX_OPTIONS}개까지예요.`);
  if (existing.some((o) => o.date === date)) return fail("이미 후보에 있는 날짜예요.");
  const [row] = await db.insert(pollOptions).values({ pollId: poll.id, date, slot }).returning({ id: pollOptions.id });
  return { ok: true, id: row.id };
}

/** 후보 하나에 표를 넣거나 뺀다 (F-08). */
export async function setVote(meetingId: string, userId: string, optionId: string, on: boolean): Promise<Result> {
  const me = await membership(meetingId, userId);
  if (!me) return fail("이 모임의 참여자가 아니에요.");
  await finalizeDuePolls(meetingId);
  const poll = await openPollOf(meetingId);
  if (!poll) return fail("투표가 이미 끝났어요.");
  const db = getDb();
  const [option] = await db
    .select({ id: pollOptions.id })
    .from(pollOptions)
    .where(and(eq(pollOptions.id, optionId), eq(pollOptions.pollId, poll.id)))
    .limit(1);
  if (!option) return fail("없는 후보예요. 새로 고쳐 주세요.");
  if (on) {
    await db.insert(votes).values({ optionId, participantId: me.pid }).onConflictDoNothing();
  } else {
    await db.delete(votes).where(and(eq(votes.optionId, optionId), eq(votes.participantId, me.pid)));
  }
  return { ok: true };
}

/** 방장이 지금 마감한다. 자동 마감과 같은 규칙으로 확정한다 (F-09). */
export async function closePollNow(meetingId: string, userId: string): Promise<Result> {
  const me = await membership(meetingId, userId);
  if (!me?.isHost) return fail("투표는 방장만 마감할 수 있어요.");
  const poll = await openPollOf(meetingId);
  if (!poll) return fail("진행 중인 투표가 없어요.");
  await finalizePoll(poll.id, meetingId);
  return { ok: true };
}

/** 확정 변경 (F-09). 마지막 투표의 다른 후보로 바꾼다. 자동 확정과 다르면 '변경됨'. */
export async function changeConfirmed(meetingId: string, userId: string, optionId: string): Promise<Result> {
  const me = await membership(meetingId, userId);
  if (!me?.isHost) return fail("확정은 방장만 바꿀 수 있어요.");
  const db = getDb();
  const [option] = await db
    .select({ id: pollOptions.id, date: pollOptions.date, slot: pollOptions.slot, pollId: polls.id, status: polls.status })
    .from(pollOptions)
    .innerJoin(polls, eq(pollOptions.pollId, polls.id))
    .where(and(eq(pollOptions.id, optionId), eq(polls.meetingId, meetingId)))
    .limit(1);
  if (!option) return fail("없는 후보예요. 새로 고쳐 주세요.");
  if (option.status === "open") return fail("투표가 끝난 뒤에 바꿀 수 있어요.");

  const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, option.pollId));
  const counts = await db
    .select({ optionId: votes.optionId, n: sql<number>`count(*)::int` })
    .from(votes)
    .where(inArray(votes.optionId, options.map((o) => o.id)))
    .groupBy(votes.optionId);
  const auto = pickWinner(
    options.map((o) => ({
      id: o.id,
      date: o.date,
      slot: o.slot as Slot,
      votes: counts.find((c) => c.optionId === o.id)?.n ?? 0,
    })),
  );
  await db.batch([
    db.update(polls).set({ status: "confirmed" }).where(eq(polls.id, option.pollId)),
    db
      .update(meetings)
      .set({ confirmedDate: option.date, confirmedSlot: option.slot, confirmedChanged: auto?.id !== option.id })
      .where(eq(meetings.id, meetingId)),
  ]);
  return { ok: true };
}
