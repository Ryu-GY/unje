import { describe, expect, it } from "vitest";
import type { MeetingView } from "@/lib/meeting-view";
import { checkOpenPoll, deadlineAt, deadlineDate, suggestOptions } from "@/lib/poll-rules";

function view(availability: MeetingView["availability"]): MeetingView {
  return {
    id: "m",
    name: "시험",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    meId: "a",
    hostId: "a",
    people: ["a", "b", "c"].map((id) => ({ id, name: id, color: "#000", inputDone: true })),
    availability,
    poll: null,
  };
}

describe("suggestOptions", () => {
  const m = view({
    a: { "2027-01-10": "all_day", "2027-01-05": "pm", "2027-01-03": "am" },
    b: { "2027-01-10": "all_day", "2027-01-05": "pm" },
    c: { "2027-01-10": "am", "2027-01-05": "all_day" },
  });

  it("되는 사람이 많은 순, 같으면 이른 날", () => {
    const s = suggestOptions(m, "2026-12-15");
    expect(s.map((x) => x.date)).toEqual(["2027-01-05", "2027-01-10", "2027-01-03"]);
  });
  it("가장 많이 되는 시간대를 고르고 모두 되는지 표시한다", () => {
    const s = suggestOptions(m, "2026-12-15");
    expect(s[0]).toEqual({ date: "2027-01-05", slot: "pm", count: 3, everyone: true });
    expect(s[1]).toEqual({ date: "2027-01-10", slot: "am", count: 3, everyone: true });
  });
  it("지난 날짜는 빼고 추천한다", () => {
    expect(suggestOptions(m, "2027-01-06").map((x) => x.date)).toEqual(["2027-01-10"]);
  });
});

describe("마감 시각", () => {
  it("마감일 밤 12시(서울)이고, 다시 마감일로 돌아온다", () => {
    const at = deadlineAt("2027-01-05");
    expect(at.toISOString()).toBe("2027-01-05T15:00:00.000Z");
    expect(deadlineDate(at)).toBe("2027-01-05");
  });
});

describe("checkOpenPoll", () => {
  const range = { startDate: "2027-01-01", endDate: "2027-01-31" };
  const two = [
    { date: "2027-01-05", slot: "pm" as const },
    { date: "2027-01-10", slot: "am" as const },
  ];
  it("올바른 입력은 통과", () => {
    expect(checkOpenPoll({ options: two, deadline: "2026-12-20" }, range, "2026-12-15")).toBeNull();
  });
  it("후보는 2~10개", () => {
    expect(checkOpenPoll({ options: two.slice(0, 1), deadline: "2026-12-20" }, range, "2026-12-15")).toMatch("2개");
  });
  it("중복 후보, 기간 밖, 지난 마감일은 막는다", () => {
    expect(checkOpenPoll({ options: [two[0], two[0]], deadline: "2026-12-20" }, range, "2026-12-15")).toMatch("두 번");
    expect(
      checkOpenPoll({ options: [two[0], { date: "2027-02-01", slot: "am" }], deadline: "2026-12-20" }, range, "2026-12-15"),
    ).toMatch("기간 밖");
    expect(checkOpenPoll({ options: two, deadline: "2026-12-14" }, range, "2026-12-15")).toMatch("마감일");
  });
});
