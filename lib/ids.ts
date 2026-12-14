const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // 헷갈리는 l, o, 0, 1은 뺐다

/** 모임 링크에 쓰는 추측하기 어려운 10자리 ID. */
export function meetingId(length = 10): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}
