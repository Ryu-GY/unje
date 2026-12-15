import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";

export const metadata: Metadata = { title: "개인정보 처리방침 · 언제됨" };

const ISSUES = "https://github.com/Ryu-GY/unje/issues";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-[18px] pt-[18px] pb-10 leading-relaxed">
      <header className="flex items-center gap-2.5">
        <BackLink label="언제됨으로 돌아가기" />
        <h1 className="font-display text-[24px]">개인정보 처리방침</h1>
      </header>
      <p className="mt-2 text-sm text-muted">시행일: 2026년 12월 15일</p>

      <p className="mt-6">
        언제됨은 친구들과 약속 날짜를 정하는 개인 프로젝트 서비스예요. 서비스에 꼭 필요한 정보만 받고, 모임이
        끝나면 지워요.
      </p>

      <Section title="1. 받는 정보">
        <ul className="list-disc space-y-1 pl-5">
          <li>카카오 로그인으로 받는 정보: 카카오 회원번호, 닉네임(필수), 프로필 사진(선택)</li>
          <li>서비스를 쓰면서 직접 입력하는 정보: 모임 이름, 모임에서 쓰는 표시 이름, 가능한 날짜와 시간대, 투표 내용</li>
          <li>로그인을 유지하기 위한 세션 정보</li>
        </ul>
        <p className="mt-2">전화번호, 이메일, 생년월일 같은 정보는 받지 않아요.</p>
      </Section>

      <Section title="2. 쓰는 곳">
        <ul className="list-disc space-y-1 pl-5">
          <li>로그인하고 본인을 확인하는 데</li>
          <li>모임 참여자에게 이름과 가능한 날짜, 투표 결과를 보여 주는 데</li>
        </ul>
        <p className="mt-2">광고나 마케팅에는 쓰지 않고, 다른 곳에 팔거나 넘기지 않아요.</p>
      </Section>

      <Section title="3. 보관 기간과 삭제">
        <ul className="list-disc space-y-1 pl-5">
          <li>모임 정보(가능한 날짜, 투표 등)는 모임 기간이 끝나고 30일이 지나면 자동으로 지워요.</li>
          <li>카카오 계정에서 언제됨 연결을 끊으면 그 사용자의 정보를 바로 지워요.</li>
          <li>삭제를 원하면 아래 문의처로 알려 주세요. 확인하는 대로 지워요.</li>
        </ul>
      </Section>

      <Section title="4. 처리를 맡기는 곳과 국외 이전">
        <p>서비스를 운영하려고 아래 회사의 서버를 써요. 정보는 이 서버에 저장되고 처리돼요.</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            데이터브릭스(Databricks, Inc., 네온 데이터베이스 운영): 정보를 싱가포르 지역 서버에 저장해요. 문의:
            privacy@databricks.com
          </li>
          <li>
            베셀(Vercel Inc.): 웹사이트를 운영해요. 요청은 싱가포르 지역 서버에서 처리하고, 회사는 미국에 있어요.
            문의: privacy@vercel.com
          </li>
          <li>카카오: 로그인</li>
        </ul>
        <p className="mt-2">
          이전되는 정보는 1번의 정보 전부예요. 서비스를 쓸 때마다 암호화된 인터넷 연결로 보내지고, 3번의 보관 기간이
          지나면 지워져요. 국외 이전을 원하지 않으면 서비스를 쓰지 않거나 카카오 연결을 끊으면 돼요. 이 경우 서비스를 쓸
          수 없어요.
        </p>
      </Section>

      <Section title="5. 이용자의 권리">
        <p>내 정보를 보거나, 고치거나, 지워 달라고 언제든 요청할 수 있어요.</p>
      </Section>

      <Section title="6. 문의">
        <p>
          개인정보와 관련된 문의는{" "}
          <a className="underline" href={ISSUES} target="_blank" rel="noreferrer">
            깃허브 저장소의 이슈
          </a>
          로 남겨 주세요.
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}
