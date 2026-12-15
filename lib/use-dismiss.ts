"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

// 열린 창·메뉴들. 맨 위(마지막)가 Esc·뒤로가기를 받는다.
const stack: Array<{ close: () => void; esc: boolean }> = [];
let entryPushed = false; // 창 때문에 넣어 둔 방문 기록이 있는지
let ignorePop = false; // 우리가 직접 history.back() 한 건 무시

function onPop() {
  if (ignorePop) {
    ignorePop = false;
    return;
  }
  entryPushed = false;
  const top = stack.at(-1);
  if (!top) return;
  top.close();
}

function onKey(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  const top = stack.at(-1);
  if (!top || !top.esc) return;
  e.preventDefault();
  top.close();
}

let listening = false;
function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener("popstate", onPop);
  window.addEventListener("keydown", onKey);
}

/** 창을 닫으면서 바로 다른 화면으로 갈 때 부른다. 창 때문에 넣은 기록을 되돌리지 않고 그 자리를 새 화면이 쓰게 둔다. */
export function releaseDismissEntry() {
  entryPushed = false;
}

/**
 * 열려 있는 동안 Esc나 휴대폰 뒤로가기를 누르면 화면을 떠나지 않고 이 창(메뉴)만 닫는다.
 * 메뉴 → 창처럼 바로 이어서 열리면 방문 기록 하나를 같이 쓴다.
 */
export function useDismiss(open: boolean, onClose: () => void, { esc = true }: { esc?: boolean } = {}) {
  const cb = useRef(onClose);
  useLayoutEffect(() => {
    cb.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    listen();
    const item = { close: () => cb.current(), esc };
    stack.push(item);
    if (!entryPushed) {
      window.history.pushState({ ...window.history.state, unjeDismiss: true }, "");
      entryPushed = true;
    }
    return () => {
      const i = stack.indexOf(item);
      if (i >= 0) stack.splice(i, 1);
      // 버튼으로 닫혀서 기록이 남아 있으면, 다른 창이 곧바로 열리지 않을 때만 되돌린다.
      setTimeout(() => {
        // 그사이 다른 화면으로 넘어갔으면(기록 맨 위가 우리 것이 아니면) 건드리지 않는다.
        if (stack.length === 0 && entryPushed && window.history.state?.unjeDismiss) {
          entryPushed = false;
          ignorePop = true;
          window.history.back();
        }
      }, 0);
    };
  }, [open, esc]);
}
