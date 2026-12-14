import { describe, expect, it } from "vitest";
import { addDays, eachDay, todaySeoul } from "@/lib/dates";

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
