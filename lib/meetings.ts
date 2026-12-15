import "server-only";
import { and, asc, desc, eq, inArray, lt, sql } from "drizzle-orm";
import type { Slot } from "./availability";
import { addDays, todaySeoul } from "./dates";
import { getDb } from "./db";
import { accounts, availability, meetings, participants, pollOptions, polls, users, votes } from "./db/schema";
import { meetingId } from "./ids";
import type { MeetingView } from "./meeting-view";
import { checkDisplayName, checkMeetingInput, MAX_PEOPLE, pickColor } from "./meeting-rules";
import { deadlineDate } from "./poll-rules";
import { finalizeDuePolls } from "./polls";

/** 기간 종료일에서 이만큼 지나면 모임을 지운다 (기능정의서 정책). */
export const RETENTION_DAYS = 30;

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
  const query = () =>
    db
      .select({
        id: meetings.id,
        name: meetings.name,
        startDate: meetings.startDate,
        endDate: meetings.endDate,
        confirmedDate: meetings.confirmedDate,
        confirmedSlot: meetings.confirmedSlot,
        isHost: sql<boolean>`${meetings.hostUserId} = ${userId}`,
        inputDone: participants.inputDone,
        people: sql<number>`(select count(*)::int from ${participants} p2 where p2.meeting_id = ${meetings.id})`,
        openDeadline: sql<string | null>`(select min(${polls.deadline})::text from ${polls} where ${polls.meetingId} = ${meetings.id} and ${polls.status} = 'open')`,
        everyoneIn: sql<boolean>`not exists (select 1 from ${participants} p3 where p3.meeting_id = ${meetings.id} and not p3.input_done)`,
        hasPoll: sql<boolean>`exists (select 1 from ${polls} where ${polls.meetingId} = ${meetings.id})`,
        voted: sql<boolean>`exists (select 1 from ${votes} v join ${pollOptions} o on o.id = v.option_id join ${polls} pl on pl.id = o.poll_id where pl.meeting_id = ${meetings.id} and pl.status = 'open' and v.participant_id = ${participants.id})`,
      })
      .from(participants)
      .innerJoin(meetings, eq(participants.meetingId, meetings.id))
      .where(eq(participants.userId, userId))
      .orderBy(desc(meetings.createdAt));

  let rows = await query();
  // 마감이 지났는데 아직 안 닫힌 투표가 있으면 여기서 확정하고 다시 읽는다
  const due = rows.filter((r) => r.openDeadline && new Date(r.openDeadline) <= new Date());
  if (due.length) {
    for (const r of due) await finalizeDuePolls(r.id);
    rows = await query();
  }
  return rows.map((r) => ({
    ...r,
    openDeadline: r.openDeadline ? deadlineDate(new Date(r.openDeadline)) : null,
  }));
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
  for (const r of rows) {
    // 기간을 줄였을 때 밖으로 나간 일정은 숨긴다 (지우지는 않는다)
    if (r.date >= m.startDate && r.date <= m.endDate) byPerson[r.participantId][r.date] = r.slot as Slot;
  }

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

  // 기간 밖에 숨어 있는 일정은 건드리지 않는다
  const del = db
    .delete(availability)
    .where(
      and(
        eq(availability.participantId, row.pid),
        sql`${availability.date} between ${row.start} and ${row.end}`,
      ),
    );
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

/** 기간 끝나고 30일 지난 모임을 지운다 (보관 기간). 참여자·일정·투표는 외래 키로 함께 지워진다. */
export async function deleteExpiredMeetings(today = todaySeoul()) {
  const db = getDb();
  const cutoff = addDays(today, -RETENTION_DAYS);
  const gone = await db.delete(meetings).where(lt(meetings.endDate, cutoff)).returning({ id: meetings.id });
  return gone.length;
}

/**
 * 카카오 연결이 끊긴 사용자를 지운다. 그 사람이 방장인 모임도 함께 지운다 (방장 없는 모임이 남지 않게).
 * 세션·계정·참여 기록은 외래 키로 함께 지워진다.
 */
export async function deleteKakaoUser(kakaoUserId: string) {
  const db = getDb();
  const [acc] = await db
    .select({ userId: accounts.userId })
    .from(accounts)
    .where(and(eq(accounts.provider, "kakao"), eq(accounts.providerAccountId, kakaoUserId)))
    .limit(1);
  if (!acc) return false;
  await db.batch([
    db.delete(meetings).where(eq(meetings.hostUserId, acc.userId)),
    db.delete(users).where(eq(users.id, acc.userId)),
  ]);
  return true;
}

/**
 * 모임 이름·기간 고치기 (방장). 진행 중인 투표가 있으면 기간은 못 바꾼다.
 * 새 기간 밖의 일정은 지우지 않고 숨긴다 (기간을 다시 넓히면 돌아온다).
 */
export async function updateMeeting(
  id: string,
  userId: string,
  input: { name: string; startDate: string; endDate: string },
): Promise<Result<null>> {
  const db = getDb();
  const [m] = await db.select().from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!m) return { ok: false, error: "모임을 찾을 수 없어요." };
  if (m.hostUserId !== userId) return { ok: false, error: "방장만 모임을 고칠 수 있어요." };

  const today = todaySeoul();
  // 이미 지난 시작일은 그대로 두는 것까지 허용한다
  const error = checkMeetingInput(input, m.startDate < today ? m.startDate : today);
  if (error) return { ok: false, error };

  const periodChanged = input.startDate !== m.startDate || input.endDate !== m.endDate;
  if (periodChanged) {
    const [open] = await db
      .select({ id: polls.id })
      .from(polls)
      .where(and(eq(polls.meetingId, id), eq(polls.status, "open")))
      .limit(1);
    if (open) return { ok: false, error: "투표가 진행 중이라 기간은 바꿀 수 없어요. 투표가 끝난 뒤에 바꿔 주세요." };
  }
  await db
    .update(meetings)
    .set({ name: input.name.trim(), startDate: input.startDate, endDate: input.endDate })
    .where(eq(meetings.id, id));
  return { ok: true, value: null };
}

/** 참여자 내보내기 (방장). 그 사람의 일정과 투표도 함께 지워진다. 링크로 다시 들어올 수는 있다. */
export async function removeParticipant(id: string, userId: string, participantId: string): Promise<Result<null>> {
  const db = getDb();
  const [m] = await db.select({ host: meetings.hostUserId }).from(meetings).where(eq(meetings.id, id)).limit(1);
  if (!m || m.host !== userId) return { ok: false, error: "방장만 참여자를 내보낼 수 있어요." };
  const gone = await db
    .delete(participants)
    .where(
      and(eq(participants.id, participantId), eq(participants.meetingId, id), sql`${participants.userId} <> ${userId}`),
    )
    .returning({ id: participants.id });
  if (gone.length === 0) return { ok: false, error: "내보낼 수 없는 사람이에요. 새로 고쳐 주세요." };
  return { ok: true, value: null };
}
