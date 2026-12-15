"use client";

import { useState } from "react";

/** 참여 링크 공유 (F-02). 휴대폰은 기본 공유 창, 안 되면 링크 복사. */
export function useShareLink(meetingId: string, name: string) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${location.origin}/m/${meetingId}/join`;
    if (navigator.share) {
      // 공유 창을 그냥 닫아도 오류가 나므로 무시한다
      await navigator.share({ title: name, text: `「${name}」 언제 될지 같이 정해요`, url }).catch(() => {});
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // 브라우저가 복사를 막으면 직접 복사할 수 있게 링크를 보여 준다
      window.prompt("이 링크를 복사해서 보내 주세요", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return { share, copied };
}

/** 참여자가 나 혼자일 때 위에 띄우는 초대 버튼. */
export function ShareButton({ meetingId, name }: { meetingId: string; name: string }) {
  const { share, copied } = useShareLink(meetingId, name);
  return (
    <button onClick={share} className="h-12 w-full rounded-[14px] bg-ink text-[15px] font-extrabold text-cream">
      {copied ? "링크를 복사했어요" : "친구 초대 링크 보내기"}
    </button>
  );
}
