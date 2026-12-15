import { timingSafeEqual } from "node:crypto";
import { deleteKakaoUser } from "@/lib/meetings";

// 카카오 '연결 끊기 알림'. 사용자가 카카오에서 이 앱과의 연결을 끊으면 카카오가 부른다.
// 카카오는 앱의 어드민 키를 "Authorization: KakaoAK {키}"로 보내므로, 같은 키인지 확인한 뒤 지운다.
// 카카오 콘솔에서 GET·POST 중 하나를 고를 수 있어 둘 다 받는다.

const KAKAO_APP_ID = "1694668";

function sameSecret(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function handle(request: Request, params: URLSearchParams) {
  const adminKey = process.env.KAKAO_ADMIN_KEY;
  const header = request.headers.get("authorization") ?? "";
  if (!adminKey || !sameSecret(header, `KakaoAK ${adminKey}`)) {
    return new Response("Unauthorized", { status: 401 });
  }
  const appId = params.get("app_id");
  const userId = params.get("user_id");
  if (appId !== KAKAO_APP_ID || !userId || !/^\d+$/.test(userId)) {
    return new Response("Bad Request", { status: 400 });
  }
  await deleteKakaoUser(userId);
  // 이미 지워진 사용자여도 카카오가 다시 보내지 않게 성공으로 답한다
  return new Response("OK");
}

export async function GET(request: Request) {
  return handle(request, new URL(request.url).searchParams);
}

export async function POST(request: Request) {
  const body = await request.text();
  return handle(request, new URLSearchParams(body));
}
