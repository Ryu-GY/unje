import type { Slot } from "./availability";
import { eachDay } from "./dates";
import type { MeetingView } from "./meeting-view";

// DB 연결 전에 화면을 확인하는 데모 모임 (/m/demo). 디자인 시안과 같은 데이터.
const PEOPLE = [
  { id: "p0", name: "가영", color: "#E8590C", inputDone: true },
  { id: "p1", name: "민준", color: "#1C7ED6", inputDone: true },
  { id: "p2", name: "서연", color: "#2B8A3E", inputDone: true },
  { id: "p3", name: "지호", color: "#AE3EC9", inputDone: true },
  { id: "p4", name: "하은", color: "#C2255C", inputDone: true },
  { id: "p5", name: "도윤", color: "#0C8599", inputDone: true },
  { id: "p6", name: "유나", color: "#5F3DC4", inputDone: true },
  { id: "p7", name: "수아", color: "#A0522D", inputDone: true },
];

// 날짜별 [오전만, 오후만, 종일] 인원
const SPLIT = [
  [1, 2, 2], [2, 1, 3], [0, 2, 1], [1, 1, 1], [0, 1, 0], [1, 1, 1], [2, 2, 2], [1, 4, 3], [0, 3, 5], [1, 2, 2],
  [0, 1, 1], [1, 0, 1], [1, 3, 1], [2, 2, 2], [2, 2, 3], [0, 0, 8], [2, 1, 4], [1, 1, 1], [0, 1, 1], [0, 0, 1],
  [1, 2, 2], [0, 3, 5], [3, 1, 4], [2, 2, 3], [1, 1, 2], [0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 2, 2], [2, 3, 3], [3, 2, 3],
];

export function demoMeeting(): MeetingView {
  const days = eachDay("2027-01-01", "2027-01-31");
  const n = PEOPLE.length;
  const availability: MeetingView["availability"] = {};
  PEOPLE.forEach((p, j) => {
    const mine: Record<string, Slot> = {};
    days.forEach((date, i) => {
      const [am, pm, all] = SPLIT[i];
      const k = (j + i + 1) % n; // 날마다 사람을 돌려 가며 배정
      const slot: Slot | null = k < all ? "all_day" : k < all + am ? "am" : k < all + am + pm ? "pm" : null;
      if (slot) mine[date] = slot;
    });
    availability[p.id] = mine;
  });

  return {
    id: "demo",
    name: "신년회 언제 볼래?",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    meId: "p0",
    hostId: "p0",
    people: PEOPLE,
    availability,
    poll: {
      status: "open",
      deadline: "2027-01-05",
      options: [
        { id: "o1", date: "2027-01-16", slot: "all_day", voters: ["p0", "p1", "p2", "p4", "p6"] },
        { id: "o2", date: "2027-01-22", slot: "pm", voters: ["p3", "p4", "p5"] },
        { id: "o3", date: "2027-01-09", slot: "pm", voters: ["p2", "p5"] },
        { id: "o4", date: "2027-01-23", slot: "all_day", voters: ["p1", "p6"] },
      ],
      confirmed: null,
    },
  };
}
