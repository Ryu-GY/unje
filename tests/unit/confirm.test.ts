import { describe, expect, it } from "vitest";
import { pickWinner } from "@/lib/confirm";

describe("pickWinner", () => {
  it("최다 득표 후보를 고른다", () => {
    const w = pickWinner([
      { id: "a", date: "2027-01-10", slot: "pm", votes: 2 },
      { id: "b", date: "2027-01-12", slot: "am", votes: 4 },
    ]);
    expect(w?.id).toBe("b");
  });

  it("동점이면 가장 이른 날짜", () => {
    const w = pickWinner([
      { id: "a", date: "2027-01-12", slot: "all_day", votes: 3 },
      { id: "b", date: "2027-01-10", slot: "pm", votes: 3 },
    ]);
    expect(w?.id).toBe("b");
  });

  it("날짜도 같으면 종일 > 오전 > 오후", () => {
    const w = pickWinner([
      { id: "pm", date: "2027-01-10", slot: "pm", votes: 3 },
      { id: "am", date: "2027-01-10", slot: "am", votes: 3 },
    ]);
    expect(w?.id).toBe("am");
  });

  it("표가 없으면 확정하지 않는다", () => {
    expect(pickWinner([{ id: "a", date: "2027-01-10", slot: "am", votes: 0 }])).toBeNull();
    expect(pickWinner([])).toBeNull();
  });
});
