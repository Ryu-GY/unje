// 투표 규칙 (기능정의서 F-07~F-09). DB 없이 테스트할 수 있게 순수 함수로 둔다.
import { splitByDay, type DaySplit, type Slot } from "./availability";
import { addDays, eachDay, todaySeoul } from "./dates";
import type { MeetingView } from "./meeting-view";

export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 10;

/** 그 시간대에 되는 사람 수. 종일은 오전·오후 둘 다 되는 사람만 센다. */
export function availableFor(s: DaySplit, slot: Slot): number {
  if (slot === "am") return s.amOnly + s.allDay;
  if (slot === "pm") return s.pmOnly + s.allDay;
  return s.allDay;
}

/** 후보에 넣을 시간대: 오전·오후 중 더 많이 되는 쪽, 같으면 종일. */
export function bestSlot(s: DaySplit): Slot {
  const am = s.amOnly + s.allDay;
  const pm = s.pmOnly + s.allDay;
  return am === pm ? "all_day" : am > pm ? "am" : "pm";
}

export type Suggestion = { date: string; slot: Slot; count: number; everyone: boolean };

/**
 * 투표 후보 추천: 오늘부터 기간 끝까지, 되는 사람이 많은 순(같으면 이른 날).
 * 아무도 안 되는 날은 뺀다. 날짜마다 가장 많이 되는 시간대 하나만 낸다.
 */
export function suggestOptions(m: MeetingView, today: string, limit = 20): Suggestion[] {
  const rows = Object.values(m.availability).flatMap((byDate) =>
    Object.entries(byDate).map(([date, slot]) => ({ date, slot })),
  );
  const split = splitByDay(rows);
  const n = m.people.length;
  const from = m.startDate > today ? m.startDate : today;
  const out: Suggestion[] = [];
  for (const date of eachDay(from, m.endDate)) {
    const s = split.get(date);
    if (!s) continue;
    const slot = bestSlot(s);
    // 종일이 최선이면 오전·오후 둘 다 같은 수라는 뜻이라, 종일 가능 인원 대신 반쪽 인원으로 센다
    const count = slot === "all_day" ? s.amOnly + s.allDay : availableFor(s, slot);
    if (count === 0) continue;
    out.push({ date, slot, count, everyone: count === n });
  }
  return out.sort((a, b) => b.count - a.count || a.date.localeCompare(b.date)).slice(0, limit);
}

/** 마감일(서울 날짜) 밤 12시. 그 날 끝까지 투표할 수 있다. */
export function deadlineAt(date: string): Date {
  return new Date(`${addDays(date, 1)}T00:00:00+09:00`);
}

/** 마감 시각을 화면에 보이는 마감일(서울 날짜)로. deadlineAt의 반대. */
export function deadlineDate(at: Date): string {
  return todaySeoul(new Date(at.getTime() - 1));
}

/** 투표 열기 입력 검사. 문제가 없으면 null. */
export function checkOpenPoll(
  input: { options: { date: string; slot: Slot }[]; deadline: string },
  range: { startDate: string; endDate: string },
  today: string,
): string | null {
  const { options, deadline } = input;
  if (options.length < MIN_OPTIONS) return `후보를 ${MIN_OPTIONS}개 이상 골라 주세요.`;
  if (options.length > MAX_OPTIONS) return `후보는 ${MAX_OPTIONS}개까지예요.`;
  const keys = new Set(options.map((o) => `${o.date}|${o.slot}`));
  if (keys.size !== options.length) return "같은 후보가 두 번 들어 있어요.";
  if (options.some((o) => o.date < range.startDate || o.date > range.endDate))
    return "모임 기간 밖의 날짜가 있어요.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || deadline < today) return "마감일은 오늘이나 그 뒤로 골라 주세요.";
  return null;
}
