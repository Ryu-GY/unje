import type { Slot } from "./availability";

export type Candidate = { id: string; date: string; slot: Slot; votes: number };

const SLOT_ORDER: Record<Slot, number> = { all_day: 0, am: 1, pm: 2 };

/**
 * 마감 때 자동으로 확정할 후보를 고른다.
 * 최다 득표 → 가장 이른 날짜 → 종일 > 오전 > 오후 순. 표가 하나도 없으면 null (확정 없이 닫는다).
 */
export function pickWinner(candidates: Candidate[]): Candidate | null {
  const sorted = [...candidates].sort(
    (a, b) =>
      b.votes - a.votes || a.date.localeCompare(b.date) || SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot],
  );
  const best = sorted[0];
  return best && best.votes > 0 ? best : null;
}
