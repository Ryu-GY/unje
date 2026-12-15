// 모임 만들기·참여 규칙 (기능정의서 F-01, F-03). DB 없이 테스트할 수 있게 순수 함수로 둔다.

export const NAME_MAX = 30;
export const DISPLAY_NAME_MAX = 10;
export const MAX_DAYS = 90;
export const MAX_PEOPLE = 20;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/** 모임 입력을 검사한다. 문제가 없으면 null, 있으면 사용자에게 보여 줄 문장. */
export function checkMeetingInput(
  input: { name: string; startDate: string; endDate: string },
  today: string,
): string | null {
  const name = input.name.trim();
  if (!name) return "모임 이름을 적어 주세요.";
  if (name.length > NAME_MAX) return `모임 이름은 ${NAME_MAX}자까지 쓸 수 있어요.`;
  if (!DATE_RE.test(input.startDate) || !DATE_RE.test(input.endDate)) return "날짜를 골라 주세요.";
  if (input.startDate < today) return "시작일은 오늘이나 그 뒤로 골라 주세요.";
  if (input.endDate < input.startDate) return "종료일은 시작일과 같거나 그 뒤여야 해요.";
  if (daysBetween(input.startDate, input.endDate) + 1 > MAX_DAYS) return `기간은 최대 ${MAX_DAYS}일까지예요.`;
  return null;
}

/** 표시 이름을 검사한다. taken은 그 모임에서 이미 쓰는 이름들. */
export function checkDisplayName(name: string, taken: string[]): string | null {
  const n = name.trim();
  if (!n) return "표시 이름을 적어 주세요.";
  if (n.length > DISPLAY_NAME_MAX) return `표시 이름은 ${DISPLAY_NAME_MAX}자까지예요.`;
  if (taken.includes(n)) return "이 모임에 같은 이름이 있어요. 다른 이름으로 해 주세요.";
  return null;
}

/** 참여자 색. 서로 잘 구분되는 20가지. */
export const PERSON_COLORS = [
  "#C84D0A", "#1A76C9", "#29843C", "#AE3EC9", "#C2255C",
  "#0C8093", "#5F3DC4", "#A0522D", "#B35D00", "#364FC7",
  "#51820B", "#862E9C", "#D6336C", "#0B6E7F", "#7048E8",
  "#795548", "#AA6300", "#4263EB", "#2B6A3C", "#495057",
];

/** 아직 안 쓴 색 중 첫 번째. 다 쓰였으면 순서대로 다시 쓴다. */
export function pickColor(used: string[]): string {
  return PERSON_COLORS.find((c) => !used.includes(c)) ?? PERSON_COLORS[used.length % PERSON_COLORS.length];
}

/** 카카오 닉네임을 표시 이름 기본값으로. 길면 자른다. */
export function defaultDisplayName(nickname: string | null | undefined): string {
  return (nickname ?? "").trim().slice(0, DISPLAY_NAME_MAX);
}
