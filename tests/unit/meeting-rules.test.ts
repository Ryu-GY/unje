import { describe, expect, it } from "vitest";
import {
  checkDisplayName,
  checkMeetingInput,
  defaultDisplayName,
  PERSON_COLORS,
  pickColor,
} from "@/lib/meeting-rules";

const today = "2026-12-15";

describe("checkMeetingInput", () => {
  const ok = { name: "신년회", startDate: "2027-01-01", endDate: "2027-01-31" };

  it("올바른 입력은 통과한다", () => {
    expect(checkMeetingInput(ok, today)).toBeNull();
  });
  it("이름이 비었거나 30자를 넘으면 막는다", () => {
    expect(checkMeetingInput({ ...ok, name: "  " }, today)).toMatch("이름");
    expect(checkMeetingInput({ ...ok, name: "가".repeat(31) }, today)).toMatch("30자");
  });
  it("오늘 이전 시작일은 막는다", () => {
    expect(checkMeetingInput({ ...ok, startDate: "2026-12-14" }, today)).toMatch("오늘");
  });
  it("오늘 시작은 된다", () => {
    expect(checkMeetingInput({ ...ok, startDate: today, endDate: today }, today)).toBeNull();
  });
  it("종료일이 시작일보다 앞이면 막는다", () => {
    expect(checkMeetingInput({ ...ok, endDate: "2026-12-31" }, today)).toMatch("종료일");
  });
  it("90일까지는 되고 91일은 막는다", () => {
    expect(checkMeetingInput({ ...ok, startDate: "2027-01-01", endDate: "2027-03-31" }, today)).toBeNull();
    expect(checkMeetingInput({ ...ok, startDate: "2027-01-01", endDate: "2027-04-01" }, today)).toMatch("90일");
  });
});

describe("checkDisplayName", () => {
  it("10자까지, 모임 안에서 중복 없이", () => {
    expect(checkDisplayName("가영", [])).toBeNull();
    expect(checkDisplayName("가".repeat(11), [])).toMatch("10자");
    expect(checkDisplayName(" 가영 ", ["가영"])).toMatch("같은 이름");
  });
});

describe("pickColor", () => {
  it("안 쓴 색을 고른다", () => {
    expect(pickColor([])).toBe(PERSON_COLORS[0]);
    expect(pickColor([PERSON_COLORS[0]])).toBe(PERSON_COLORS[1]);
  });
});

describe("defaultDisplayName", () => {
  it("닉네임을 10자로 자른다", () => {
    expect(defaultDisplayName("아주아주긴닉네임입니다요")).toBe("아주아주긴닉네임입니");
    expect(defaultDisplayName(null)).toBe("");
  });
});
