export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  // TODO: 마감 지난 open 투표 확정 (lib/confirm.ts), 기간 끝나고 30일 지난 모임 삭제
  return Response.json({ ok: true });
}
