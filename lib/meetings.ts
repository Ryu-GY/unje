import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { Slot } from "./availability";
import { todaySeoul } from "./dates";
import { getDb } from "./db";
import { availability, meetings, participants, pollOptions, polls, votes } from "./db/schema";
import { meetingId } from "./ids";
import type { MeetingView } from "./meeting-view";
import { checkDisplayName, checkMeetingInput, MAX_PEOPLE, pickColor } from "./meeting-rules";
import { deadlineDate } from "./poll-rules";
import { finalizeDuePolls } from "./polls";

type Result<T> = { ok: true; value: T } | { ok: false; error: string };

/** 모임을 만들고 만든 사람을 방장으로 참여시킨다 (F-01). */
export async function createMeeting(input: {
  userId: string;
  hostName: string;
  name: string;
  startDate: string;
  endDate: string;
}): Promise<Result<string>> {
  const error =
    checkMeetingInput(input, todaySeoul()) ?? checkDisplayName(input.hostName, []);
  if (error) return { ok: false, error };

  const db = getDb();
  const id = meetingId();
  // neon-http는 batch를 한 트랜잭션으로 보낸다. 모임만 생기고 방장이 빠지는 일이 없다.
  await db.batch([
    db.insert(meetings).values({
      id,
      name: input.name.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      hostUserId: input.userId,
    }),
    db.insert(participants).values({
      meetingId: id,
      userId: input.userId,
      displayName: input.hostName.trim(),
      color: pickColor([]),
    }),
  ]);
  return { ok: true, value: id };
}

/** 참여 화면에 보여 줄 모임 정보. 없는 모임이면 null. */
export async function getMeetingSummary(id: string) {
  const db = getDb();
  const [m] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!m) return null;
  const people = await db
    .select({ userId: participants.userId, displayName: participants.displayName })
    .from(participants)
    .where(eq(participants.meetingId, id));
  return { ...m, people };
}

/** 링크로 들어온 사람을 참여시킨다 (F-03). 이미 참여했으면 그대로 성공. */
export async function joinMeeting(input: {
  meetingId: string;
  userId: string;
  displayName: string;
}): Promise<Result<null>> {
  const db = getDb();
  const people = await db
    .select({ userId: participants.userId, displayName: participants.displayName, color: participants.color })
    .from(participants)
    .where(eq(participants.meetingId, input.meetingId));
  if (people.some((p) => p.userId === input.userId)) return { ok: true, value: null };
  if (people.length >= MAX_PEOPLE) return { ok: false, error: `이 모임은 이미 ${MAX_PEOPLE}명이 꽉 찼어요.` };

  const error = checkDisplayName(
    input.displayName,
    people.map((p) => p.displayName),
  );
  if (error) return { ok: false, error };

  try {
    await db.insert(participants).values({
      meetingId: input.meetingId,
      userId: input.userId,
      displayName: input.displayName.trim(),
      color: pickColor(people.map((p) => p.color)),
    });
  } catch {
    // 거의 동시에 같은 이름으로 들어온 경우 (모임 안 이름 중복 제약)
    return { ok: false, error: "이 모임에 같은 이름이 있어요. 다른 이름으로 해 주세요." };
  }
  return { ok: true, value: null };
}

/** 내가 참여한 모임 목록, 최근 만든 순. */
export async function listMyMeetings(userId: string) {
  const db = getDb();
  return db
    .select({
      id: meetings.id,
      name: meetings.name,
      startDate: meetings.startDate,
      endDate: meetings.endDate,
      confirmedDate: meetings.confirmedDate,
      isHost: sql<boolean>`${meetings.hostUserId} = ${userId}`,
    })
    .from(participants)
    .innerJoin(meetings, eq(participants.meetingId, meetings.id))
    .where(eq(participants.userId, userId))
    .orderBy(desc(meetings.createdAt));
}

/**
 * 모임 화면 데이터. 참여자가 아니면 "not-member", 없는 모임이면 null.
 * 마감이 지난 투표는 여기서 바로 확정한다 (크론은 하루 한 번이라 늦을 수 있다).
 */
export async function getMeetingView(id: string, userId: string): Promise<MeetingView | "not-member" | null> {
  const db = getDb();
  const [m] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!m) return null;

  const people = await db
    .select()
    .from(participants)
    .where(eq(participants.meetingId, id))
    .orderBy(asc(participants.joinedAt));
  const me = people.find((p) => p.userId === userId);
  if (!me) return "not-member";
  if (await finalizeDuePolls(id)) {
    const [fresh] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
    Object.assign(m, fresh);
  }
  const host = people.find((p) => p.userId === m.hostUserId);

  const ids = people.map((p) => p.id);
  const rows = await db.select().from(availability).where(inArray(availability.participantId, ids));
  const byPerson: MeetingView["availability"] = Object.fromEntries(ids.map((pid) => [pid, {}]));
  for (const r of rows) byPerson[r.participantId][r.date] = r.slot as Slot;

  // 열린 투표가 있으면 그것, 없으면 가장 최근에 닫힌 투표
  const [poll] = await db
    .select()
    .from(polls)
    .where(eq(polls.meetingId, id))
    .orderBy(sql`${polls.status} = 'open' desc`, sql`${polls.closedAt} desc nulls first`)
    .limit(1);
  let pollView: MeetingView["poll"] = null;
  if (poll) {
    const options = await db.select().from(pollOptions).where(eq(pollOptions.pollId, poll.id));
    const voteRows = options.length
      ? await db.select().from(votes).where(inArray(votes.optionId, options.map((o) => o.id)))
      : [];
    const confirmed =
      m.confirmedDate && m.confirmedSlot
        ? options.find((o) => o.date === m.confirmedDate && o.slot === m.confirmedSlot)
        : undefined;
    pollView = {
      status: poll.status,
      deadline: deadlineDate(poll.deadline),
      options: options.map((o) => ({
        id: o.id,
        date: o.date,
        slot: o.slot as Slot,
        voters: voteRows.filter((v) => v.optionId === o.id).map((v) => v.participantId),
      })),
      confirmed: confirmed ? { optionId: confirmed.id, changed: m.confirmedChanged } : null,
    };
  }

  return {
    id: m.id,
    name: m.name,
    startDate: m.startDate,
    endDate: m.endDate,
    meId: me.id,
    hostId: host?.id ?? "",
    people: people.map((p) => ({ id: p.id, name: p.displayName, color: p.color, inputDone: p.inputDone })),
    availability: byPerson,
    poll: pollView,
  };
}

export async function isMember(meetingIdValue: string, userId: string) {
  const db = getDb();
  const [row] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(and(eq(participants.meetingId, meetingIdValue), eq(participants.userId, userId)))
    .limit(1);
  return !!row;
}

/** 모임을 지운다. 방장만. 참여자·일정·투표는 외래 키로 함께 지워진다. */
export async function deleteMeeting(id: string, userId: string): Promise<Result<null>> {
  const db = getDb();
  const deleted = await db
    .delete(meetings)
    .where(and(eq(meetings.id, id), eq(meetings.hostUserId, userId)))
    .returning({ id: meetings.id });
  if (deleted.length === 0) return { ok: false, error: "방장만 모임을 지울 수 있어요." };
  return { ok: true, value: null };
}

/** 모임에서 나간다. 내 일정과 투표도 함께 지워진다. 방장은 나갈 수 없고 모임을 지워야 한다. */
export async function leaveMeeting(id: string, userId: string): Promise<Result<null>> {
  const db = getDb();
  const [m] = await db.select({ host: meetings.hostUserId }).from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!m) return { ok: false, error: "모임을 찾을 수 없어요." };
  if (m.host === userId) return { ok: false, error: "방장은 나갈 수 없어요. 모임을 지워 주세요." };
  await db.delete(participants).where(and(eq(participants.meetingId, id), eq(participants.userId, userId)));
  return { ok: true, value: null };
}

/**
 * 내 가능 일정을 통째로 바꾸고 입력 완료로 표시한다 (F-04).
 * 기간 밖 날짜는 받지 않는다. 지난 날짜는 화면에서 못 바꾸므로 받은 그대로 둔다.
 */
export async function saveMyAvailability(
  meetingIdValue: string,
  userId: string,
  marks: Record<string, Slot>,
): Promise<Result<null>> {
  const db = getDb();
  const [row] = await db
    .select({ pid: participants.id, start: meetings.startDate, end: meetings.endDate })
    .from(participants)
    .innerJoin(meetings, eq(participants.meetingId, meetings.id))
    .where(and(eq(participants.meetingId, meetingIdValue), eq(participants.userId, userId)))
    .limit(1);
  if (!row) return { ok: false, error: "이 모임의 참여자가 아니에요." };

  const SLOTS: Slot[] = ["am", "pm", "all_day"];
  const entries = Object.entries(marks);
  if (entries.some(([d, s]) => d < row.start || d > row.end || !SLOTS.includes(s))) {
    return { ok: false, error: "모임 기간 밖의 날짜가 섞여 있어요. 새로 고친 뒤 다시 해 주세요." };
  }

  const del = db.delete(availability).where(eq(availability.participantId, row.pid));
  const done = db.update(participants).set({ inputDone: true }).where(eq(participants.id, row.pid));
  await (entries.length
    ? db.batch([
        del,
        db.insert(availability).values(entries.map(([date, slot]) => ({ participantId: row.pid, date, slot }))),
        done,
      ])
    : db.batch([del, done]));
  return { ok: true, value: null };
}
