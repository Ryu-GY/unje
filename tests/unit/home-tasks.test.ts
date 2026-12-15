import { describe, expect, it } from "vitest";
import { homeTasks, type HomeMeeting } from "@/lib/home-tasks";

const base: HomeMeeting = {
  id: "a",
  name: "신년회",
  endDate: "2027-01-31",
  confirmedDate: null,
  isHost: false,
  inputDone: true,
  people: 3,
  openDeadline: null,
  everyoneIn: false,
  hasPoll: false,
  voted: false,
};
const today = "2026-12-15";

describe("homeTasks", () => {
  it("일정을 안 넣었으면 '내 일정 넣기'", () => {
    expect(homeTasks([{ ...base, inputDone: false }], today)[0]).toMatchObject({ kind: "input", href: "/m/a?tab=mine" });
  });
  it("투표 중인데 안 골랐으면 '투표하기', 골랐으면 할 일 없음", () => {
    expect(homeTasks([{ ...base, openDeadline: "2026-12-18" }], today)[0]).toMatchObject({
      kind: "vote",
      line: "투표 마감 D-3 · 아직 안 골랐어요",
    });
    expect(homeTasks([{ ...base, openDeadline: "2026-12-18", voted: true }], today)).toEqual([]);
  });
  it("방장이고 모두 넣었으면 '투표 열기'", () => {
    expect(homeTasks([{ ...base, isHost: true, everyoneIn: true }], today)[0]).toMatchObject({ kind: "open-poll" });
  });
  it("방장 혼자면 '친구 초대하기', 일정이 먼저", () => {
    expect(homeTasks([{ ...base, isHost: true, people: 1, everyoneIn: true }], today)[0]).toMatchObject({ kind: "invite" });
    expect(homeTasks([{ ...base, isHost: true, people: 1, inputDone: false }], today)[0]).toMatchObject({ kind: "input" });
  });
  it("확정됐거나 끝난 모임은 할 일이 없다", () => {
    expect(homeTasks([{ ...base, inputDone: false, confirmedDate: "2027-01-05" }], today)).toEqual([]);
    expect(homeTasks([{ ...base, inputDone: false, endDate: "2026-12-01" }], today)).toEqual([]);
  });
  it("투표 마감이 급한 것부터", () => {
    const list = [
      { ...base, id: "x", inputDone: false },
      { ...base, id: "y", openDeadline: "2026-12-20" },
      { ...base, id: "z", openDeadline: "2026-12-16" },
    ];
    expect(homeTasks(list, today).map((t) => t.meetingId)).toEqual(["z", "y", "x"]);
  });
});
