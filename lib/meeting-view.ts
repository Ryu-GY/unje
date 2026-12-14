import type { Slot } from "./availability";

/** 모임 화면 하나가 그리는 데 필요한 모든 것. DB 연결 뒤에도 이 모양으로 내려준다. */
export type Person = { id: string; name: string; color: string; inputDone: boolean };

export type PollOption = { id: string; date: string; slot: Slot; voters: string[] };

export type Poll = {
  status: "open" | "confirmed" | "closed";
  deadline: string; // 이 날짜가 끝나면(서울 기준 자정) 마감
  options: PollOption[];
  confirmed: { optionId: string; changed: boolean } | null;
};

export type MeetingView = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  meId: string;
  hostId: string;
  people: Person[];
  /** 참여자 id → 날짜 → 되는 시간대 */
  availability: Record<string, Record<string, Slot>>;
  /** 아직 투표를 연 적이 없으면 null */
  poll: Poll | null;
};

export const SLOT_NAME: Record<Slot, string> = { am: "오전", pm: "오후", all_day: "종일" };

const DOW = ["일", "월", "화", "수", "목", "금", "토"];

export function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** "2027-01-16" → "1월 16일 토" */
export function dateLabel(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일 ${DOW[dayOfWeek(date)]}`;
}

export function dowName(date: string): string {
  return DOW[dayOfWeek(date)];
}
