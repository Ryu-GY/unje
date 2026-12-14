import { describe, expect, it } from "vitest";
import {
  applyBrush,
  availableFromBusy,
  countByDay,
  isEveryoneDay,
  splitByDay,
} from "@/lib/availability";

describe("applyBrush", () => {
  it("빈 날에 칠하면 그 시간대가 된다", () => {
    expect(applyBrush(null, "am")).toBe("am");
    expect(applyBrush(null, "all_day")).toBe("all_day");
  });

  it("오전에 오후를 더하면 종일이 된다", () => {
    expect(applyBrush("am", "pm")).toBe("all_day");
  });

  it("같은 시간대로 다시 탭하면 풀린다", () => {
    expect(applyBrush("am", "am")).toBeNull();
    expect(applyBrush("all_day", "all_day")).toBeNull();
  });

  it("종일에서 오전을 풀면 오후만 남는다", () => {
    expect(applyBrush("all_day", "am")).toBe("pm");
  });

  it("오전만 있는 날을 종일로 칠하면 종일이 된다", () => {
    expect(applyBrush("am", "all_day")).toBe("all_day");
  });
});

describe("모두 되는 날", () => {
  const rows = [
    { date: "2027-01-10", slot: "am" as const },
    { date: "2027-01-10", slot: "all_day" as const },
    { date: "2027-01-11", slot: "am" as const },
    { date: "2027-01-11", slot: "pm" as const },
  ];
  const counts = countByDay(rows);

  it("종일은 오전과 오후 양쪽에 센다", () => {
    expect(counts.get("2027-01-10")).toEqual({ am: 2, pm: 1 });
  });

  it("같은 시간대에 전원이 되어야 모두 되는 날이다", () => {
    expect(isEveryoneDay(counts.get("2027-01-10"), 2)).toBe(true);
    expect(isEveryoneDay(counts.get("2027-01-11"), 2)).toBe(false);
  });
});

describe("안 되는 날 칠하기", () => {
  it("안 칠한 날은 종일 가능이다", () => {
    expect(availableFromBusy(null)).toBe("all_day");
  });
  it("오전이 안 되면 오후만 가능하다", () => {
    expect(availableFromBusy("am")).toBe("pm");
    expect(availableFromBusy("pm")).toBe("am");
  });
  it("종일 안 되면 가능한 때가 없다", () => {
    expect(availableFromBusy("all_day")).toBeNull();
  });
});

describe("splitByDay", () => {
  it("오전만·오후만·종일을 따로 센다", () => {
    const m = splitByDay([
      { date: "2027-01-10", slot: "am" },
      { date: "2027-01-10", slot: "all_day" },
      { date: "2027-01-10", slot: "all_day" },
    ]);
    expect(m.get("2027-01-10")).toEqual({ amOnly: 1, pmOnly: 0, allDay: 2 });
  });
});
