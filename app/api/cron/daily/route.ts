import { deleteExpiredMeetings } from "@/lib/meetings";
import { finalizeDuePolls } from "@/lib/polls";

// 매일 서울 새벽 3시에 돈다 (vercel.json). 모임 화면을 열 때도 마감을 확인하므로, 여기서는 아무도 안 연 모임을 챙긴다.
export async function GET(request: Request) {
  if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const finalized = await finalizeDuePolls();
  const deleted = await deleteExpiredMeetings();
  return Response.json({ ok: true, finalized, deleted });
}
