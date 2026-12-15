// 홈의 '지금 할 일' (시안 2). DB 없이 시험할 수 있게 순수 함수로 둔다.

export type HomeMeeting = {
  id: string;
  name: string;
  endDate: string;
  confirmedDate: string | null;
  isHost: boolean;
  inputDone: boolean;
  people: number;
  openDeadline: string | null;
  everyoneIn: boolean;
  hasPoll: boolean;
  voted: boolean;
};

export type HomeTask = {
  meetingId: string;
  name: string;
  kind: "input" | "vote" | "open-poll" | "invite";
  line: string;
  action: string;
  href: string;
};

function daysLeft(today: string, day: string) {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** 진행 중인 모임에서 내가 지금 해야 할 일. 투표 마감이 급한 것부터. */
export function homeTasks(list: HomeMeeting[], today: string): HomeTask[] {
  const tasks: (HomeTask & { order: number })[] = [];
  for (const m of list) {
    if (m.confirmedDate || m.endDate < today) continue;
    if (m.openDeadline && !m.voted) {
      const left = daysLeft(today, m.openDeadline);
      tasks.push({
        meetingId: m.id,
        name: m.name,
        kind: "vote",
        line: `투표 마감 ${left > 0 ? `D-${left}` : "오늘"} · 아직 안 골랐어요`,
        action: "투표하기",
        href: `/m/${m.id}?tab=vote`,
        order: left,
      });
    } else if (!m.openDeadline && !m.inputDone) {
      tasks.push({
        meetingId: m.id,
        name: m.name,
        kind: "input",
        line: "되는 날을 아직 안 칠했어요",
        action: "내 일정 넣기",
        href: `/m/${m.id}?tab=mine`,
        order: 100,
      });
    } else if (!m.openDeadline && m.isHost && m.people === 1) {
      tasks.push({
        meetingId: m.id,
        name: m.name,
        kind: "invite",
        line: "아직 혼자예요. 친구들에게 링크를 보내 주세요",
        action: "친구 초대하기",
        href: `/m/${m.id}`,
        order: 80,
      });
    } else if (!m.openDeadline && m.isHost && !m.hasPoll && m.everyoneIn && m.people >= 2) {
      tasks.push({
        meetingId: m.id,
        name: m.name,
        kind: "open-poll",
        line: "모두 일정을 넣었어요. 투표를 열 차례예요",
        action: "투표 열기",
        href: `/m/${m.id}?tab=vote`,
        order: 50,
      });
    }
  }
  return tasks
    .sort((a, b) => a.order - b.order)
    .map((t) => ({ meetingId: t.meetingId, name: t.name, kind: t.kind, line: t.line, action: t.action, href: t.href }));
}

/** 내 모임 목록 한 줄 상태. */
export function meetingStatus(m: HomeMeeting, today: string): string {
  if (m.confirmedDate) return "확정";
  if (m.endDate < today) return "끝남";
  if (m.openDeadline) return "투표 중";
  if (m.people === 1) return "친구 초대 전";
  return m.everyoneIn ? "모두 입력함" : "일정 모으는 중";
}
