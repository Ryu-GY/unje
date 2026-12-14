export type Slot = "am" | "pm" | "all_day";

type Halves = { am: boolean; pm: boolean };

function toHalves(slot: Slot | null): Halves {
  return { am: slot === "am" || slot === "all_day", pm: slot === "pm" || slot === "all_day" };
}

function fromHalves({ am, pm }: Halves): Slot | null {
  if (am && pm) return "all_day";
  if (am) return "am";
  if (pm) return "pm";
  return null;
}

/**
 * 고른 시간대(brush)로 날짜 하나를 탭했을 때의 새 상태.
 * - 오전만 칠한 날에 오후를 칠하면 종일이 된다.
 * - 같은 시간대로 다시 탭하면 그 시간대가 풀린다 (종일에서 오전을 풀면 오후만 남는다).
 * - 종일 브러시는 이미 종일이면 풀고, 아니면 종일로 칠한다.
 */
export function applyBrush(current: Slot | null, brush: Slot): Slot | null {
  const h = toHalves(current);
  if (brush === "all_day") {
    const both = h.am && h.pm;
    return fromHalves({ am: !both, pm: !both });
  }
  return fromHalves({ ...h, [brush]: !h[brush] });
}

export function covers(slot: Slot | null, half: "am" | "pm"): boolean {
  return toHalves(slot)[half];
}

export type DayCount = { am: number; pm: number };

/** 날짜별로 오전·오후 가능 인원을 센다. 종일은 양쪽에 모두 센다. */
export function countByDay(rows: { date: string; slot: Slot }[]): Map<string, DayCount> {
  const counts = new Map<string, DayCount>();
  for (const { date, slot } of rows) {
    const c = counts.get(date) ?? { am: 0, pm: 0 };
    if (covers(slot, "am")) c.am++;
    if (covers(slot, "pm")) c.pm++;
    counts.set(date, c);
  }
  return counts;
}

/** 한 시간대라도 참여자 전원이 가능한 날 = 모두 되는 날. */
export function isEveryoneDay(count: DayCount | undefined, participantCount: number): boolean {
  if (!count || participantCount === 0) return false;
  return count.am === participantCount || count.pm === participantCount;
}

const FLIP: Record<Slot, Slot | null> = { all_day: null, am: "pm", pm: "am" };

/** '안 되는 날 칠하기'로 칠한 값을 되는 시간대로 바꾼다. 안 칠한 날은 종일 가능. */
export function availableFromBusy(busy: Slot | null): Slot | null {
  return busy ? FLIP[busy] : "all_day";
}

export type DaySplit = { amOnly: number; pmOnly: number; allDay: number };

/** 날짜별로 오전만·오후만·종일 인원을 따로 센다 (달력 칸의 막대 세 줄). */
export function splitByDay(rows: { date: string; slot: Slot }[]): Map<string, DaySplit> {
  const out = new Map<string, DaySplit>();
  for (const { date, slot } of rows) {
    const s = out.get(date) ?? { amOnly: 0, pmOnly: 0, allDay: 0 };
    if (slot === "am") s.amOnly++;
    else if (slot === "pm") s.pmOnly++;
    else s.allDay++;
    out.set(date, s);
  }
  return out;
}
