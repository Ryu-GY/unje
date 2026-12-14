import { eachDay } from "@/lib/dates";
import { dayOfWeek } from "@/lib/meeting-view";

type Month = { key: string; label: string; blanks: number; days: string[] };

/** 기간을 달별로 나눈다. 첫 칸은 그 달(또는 기간 시작일)의 요일에 맞춰 비운다. */
export function splitMonths(start: string, end: string): Month[] {
  const months: Month[] = [];
  for (const d of eachDay(start, end)) {
    const key = d.slice(0, 7);
    let cur = months.at(-1);
    if (!cur || cur.key !== key) {
      cur = { key, label: `${Number(d.slice(5, 7))}월`, blanks: dayOfWeek(d), days: [] };
      months.push(cur);
    }
    cur.days.push(d);
  }
  return months;
}

export function dayNumberColor(date: string): string {
  const w = dayOfWeek(date);
  return w === 0 ? "text-sun" : w === 6 ? "text-sat" : "text-ink";
}

export function MonthGrid({
  start,
  end,
  aside,
  footer,
  renderDay,
}: {
  start: string;
  end: string;
  aside?: React.ReactNode;
  footer?: React.ReactNode;
  renderDay: (date: string) => React.ReactNode;
}) {
  const months = splitMonths(start, end);
  return (
    <section className="flex flex-col gap-1.5 rounded-3xl bg-white p-3">
      {months.map((mo, i) => (
        <div key={mo.key} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1">
            <h2 className="font-display text-[19px]">{mo.label}</h2>
            {i === 0 && aside}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted" aria-hidden="true">
            <span className="text-[#C92A2A]">일</span>
            <span>월</span>
            <span>화</span>
            <span>수</span>
            <span>목</span>
            <span>금</span>
            <span className="text-[#1C64C9]">토</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: mo.blanks }, (_, b) => (
              <span key={`b${b}`} />
            ))}
            {mo.days.map((d) => (
              <div key={d} className="min-w-0">
                {renderDay(d)}
              </div>
            ))}
          </div>
        </div>
      ))}
      {footer}
    </section>
  );
}
