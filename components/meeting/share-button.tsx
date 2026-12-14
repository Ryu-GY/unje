"use client";

import { useState } from "react";

/** 참여 링크 공유 (F-02). 휴대폰은 기본 공유 시트, 안 되면 링크 복사. */
export function ShareButton({ meetingId, name, big = false }: { meetingId: string; name: string; big?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${location.origin}/m/${meetingId}/join`;
    if (navigator.share) {
      try {
        await navigator.share({ title: name, text: `「${name}」 언제 될지 같이 정해요`, url });
        return;
      } catch {
        // 공유 창을 닫은 경우: 아래 복사로 넘어가지 않고 그냥 끝낸다
        return;
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (big) {
    return (
      <button onClick={share} className="h-12 w-full rounded-2xl bg-ink text-[15px] font-extrabold text-cream">
        {copied ? "링크를 복사했어요" : "친구 초대 링크 보내기"}
      </button>
    );
  }
  return (
    <button
      onClick={share}
      aria-label={copied ? "링크를 복사했어요" : "친구 초대하기"}
      className="relative flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
      </svg>
      {copied && (
        <span className="absolute top-12 right-0 z-10 rounded-lg bg-ink px-2 py-1 text-xs whitespace-nowrap text-cream">
          링크를 복사했어요
        </span>
      )}
    </button>
  );
}
