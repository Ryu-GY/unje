// 날짜는 "2027-01-15" 같은 문자열 그대로 다룬다. Date 객체로 바꾸면 시간대 때문에 하루씩 밀릴 수 있다.

const seoulFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** 서울 기준 오늘 날짜. */
export function todaySeoul(now: Date = new Date()): string {
  return seoulFormatter.format(now);
}

export function addDays(day: string, n: number): string {
  const t = Date.parse(`${day}T00:00:00Z`) + n * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

/** start부터 end까지(둘 다 포함) 날짜 목록. */
export function eachDay(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

/** 다음 달의 마지막 날. 모임 기간 기본값(이번 달과 다음 달)에 쓴다. */
export function endOfNextMonth(day: string): string {
  const [y, m] = day.split("-").map(Number);
  // UTC 기준 (y, m+1, 0일) = 다음 달 마지막 날. m은 1부터라 m+1이 다다음 달의 0일이 된다.
  return new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
}

/** 그 날이 속한 달의 첫날과 마지막 날. */
export function monthBounds(day: string): [string, string] {
  const [y, m] = day.split("-").map(Number);
  const first = `${day.slice(0, 7)}-01`;
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return [first, last];
}

/** 이번 달부터 n개 달의 첫날 목록. 예: "2026-12-15", 3 → ["2026-12-01", "2027-01-01", "2027-02-01"] */
export function nextMonths(day: string, n: number): string[] {
  const [y, m] = day.split("-").map(Number);
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 10));
}
