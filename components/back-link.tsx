import Link from "next/link";

/** 모든 화면 왼쪽 위에 같은 모양으로 두는 뒤로(<) 버튼. */
export function BackLink({ href = "/", label = "뒤로", onClick }: { href?: string; label?: string; onClick?: React.MouseEventHandler<HTMLAnchorElement> }) {
  return (
    <Link
      href={href}
      aria-label={label}
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-white"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 18l-6-6 6-6" />
      </svg>
    </Link>
  );
}
