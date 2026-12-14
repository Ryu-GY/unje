import { describe, expect, it } from "vitest";
import { addDays, eachDay, endOfNextMonth, monthBounds, nextMonths, todaySeoul } from "@/lib/dates";

describe("dates", () => {
  it("월말과 연말을 넘긴다", () => {
    expect(addDays("2027-01-31", 1)).toBe("2027-02-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("기간의 날짜를 모두 돌려준다", () => {
    expect(eachDay("2027-02-27", "2027-03-01")).toEqual(["2027-02-27", "2027-02-28", "2027-03-01"]);
  });

  it("서울 기준으로 오늘을 계산한다", () => {
    // UTC 12월 14일 16시 = 서울 12월 15일 새벽 1시
    expect(todaySeoul(new Date("2026-12-14T16:00:00Z"))).toBe("2026-12-15");
  });
});

describe("endOfNextMonth", () => {
  it("다음 달 마지막 날을 준다", () => {
    expect(endOfNextMonth("2026-12-15")).toBe("2027-01-31");
    expect(endOfNextMonth("2027-01-31")).toBe("2027-02-28");
    expect(endOfNextMonth("2028-01-10")).toBe("2028-02-29");
    expect(endOfNextMonth("2027-07-01")).toBe("2027-08-31");
  });
});

describe("monthBounds / nextMonths", () => {
  it("달의 처음과 끝", () => {
    expect(monthBounds("2027-02-10")).toEqual(["2027-02-01", "2027-02-28"]);
  });
  it("해를 넘겨 달을 센다", () => {
    expect(nextMonths("2026-12-15", 3)).toEqual(["2026-12-01", "2027-01-01", "2027-02-01"]);
  });
});
