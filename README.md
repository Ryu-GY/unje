# 언제됨

> 친구들과 되는 날을 달력 하나에 같이 칠하고, 겹치는 날 중에서 투표로 약속 날짜를 정하는 웹 앱.

**서비스:** https://unjedoem.vercel.app · 로그인 없이 [예시 모임](https://unjedoem.vercel.app/m/demo)을 둘러볼 수 있어요.

<p align="center">
  <img src="docs/images/demo-calendar.png" width="320" alt="모두의 일정이 겹쳐 보이는 달력">
</p>

## 화면

| 시작 화면 | 내 일정 칠하기 | 투표 |
| :---: | :---: | :---: |
| <img src="docs/images/start.png" width="240" alt="시작 화면"> | <img src="docs/images/demo-mine.png" width="240" alt="내 일정 칠하기"> | <img src="docs/images/demo-vote.png" width="240" alt="투표 화면"> |
| <sub>카카오로 시작하거나 예시 모임 둘러보기</sub> | <sub>예시 모임, 오전·오후·종일로 칠하기</sub> | <sub>예시 모임, 진행 중인 투표</sub> |

카카오톡으로 초대 링크를 보내면 이런 미리보기가 붙어요.

<img src="docs/images/link-preview.png" width="480" alt="링크 미리보기 그림">

## 주요 기능

- **모임 만들기** — 이름과 기간(달 단위로 고르거나 날짜 직접 지정, 최대 90일)을 정하면 초대 링크가 나와요.
- **카카오 로그인으로 참여** — 초대 링크를 받은 친구는 카카오로 로그인하고 바로 들어와요. 한 모임에 최대 20명.
- **되는 날 칠하기** — 날짜마다 오전·오후·종일로 칠하고, 안 되는 날도 따로 칠할 수 있어요.
- **모두의 달력** — 날짜마다 몇 명이 되는지 막대로 보여 주고, 누르면 누가 언제 되는지 보여요.
- **투표** — 방장이 모두 되는 날 위주로 후보 2~10개와 마감일을 정해 투표를 열어요. 여러 개 골라도 돼요.
- **자동 확정** — 마감이 지나면 표가 가장 많은 날로 정해지고(같으면 이른 날), 방장이 바꾸면 "변경됨"으로 보여요.
- **홈의 할 일** — 일정 넣기, 투표하기, 투표 열기, 친구 초대처럼 지금 해야 할 일을 먼저 보여 줘요.
- **방장 메뉴** — 모임 이름·기간 고치기, 참여자 내보내기, 모임 지우기.
- **자동 정리** — 모임은 종료일에서 30일이 지나면 지워지고, 카카오에서 연결을 끊으면 그 사람의 정보도 지워져요.
- **휴대폰 맞춤** — 320px 화면과 큰 글자 설정에서도 깨지지 않게 맞췄고, 홈 화면에 앱처럼 추가할 수 있어요.

## 기술 스택

| 영역 | 사용 |
| --- | --- |
| 화면·서버 | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| 스타일 | Tailwind CSS 4, 글꼴 Jua · Gothic A1 |
| 로그인 | Auth.js v5 (카카오) |
| 데이터베이스 | Neon Postgres, Drizzle ORM |
| 검증 | Zod |
| 테스트 | Vitest |
| 배포 | Vercel (서울 가까운 싱가포르 지역, 매일 크론) |

## 아키텍처

```
휴대폰 브라우저
   │  페이지 요청 · Server Actions
   ▼
Next.js (Vercel)
   ├─ app/          화면과 서버 동작(모임 만들기, 칠하기 저장, 투표 …)
   ├─ lib/          규칙(기간·후보 수·확정 방법)과 DB 읽기·쓰기
   ├─ /api/auth     카카오 로그인 (Auth.js)
   ├─ /api/cron     매일 새벽: 마감된 투표 확정, 오래된 모임 삭제
   └─ /api/kakao    카카오 연결 끊기 알림 → 사용자 정보 삭제
   │
   ▼
Neon Postgres (Drizzle)
```

- **규칙은 `lib/`에 모아 단위 테스트로 지켜요.** 기간 검사, 후보 고르기, 동점 처리, 홈 할 일 순서가 화면과 따로 테스트돼요.
- **마감 확정은 두 곳에서 해요.** 모임 화면을 열 때 바로 확인하고, 아무도 안 연 모임은 매일 크론이 챙겨요.
- **예시 모임(`/m/demo`)은 DB 없이 돌아가요.** `lib/demo.ts`의 고정 데이터라 로그인 없이 기능을 체험할 수 있어요.
- **링크 미리보기·아이콘은 코드로 그려요.** `next/og`로 '됨' 도장 그림을 만들고, 필요한 글자만 담은 글꼴(`assets/jua-subset.ttf`)을 써요.

## 프로젝트 구조

```
app/
  page.tsx              홈 (로그인 전: 시작 화면, 로그인 후: 할 일과 내 모임)
  new/                  새 모임 만들기
  m/[id]/               모임 화면 (달력 · 내 일정 · 투표)
  m/[id]/join/          초대 링크로 들어오는 화면
  actions.ts            Server Actions
  api/                  로그인 · 크론 · 카카오 연결 끊기
  icon.tsx, opengraph-image.tsx, manifest.ts   아이콘 · 미리보기 · 홈 화면 추가
components/             화면 조각 (모임 탭, 창, 버튼)
lib/                    규칙, DB 접근, 날짜 계산, 예시 데이터
lib/db/schema.ts        DB 표 정의
drizzle/                DB 마이그레이션
tests/unit/             단위 테스트
docs/                   기능정의서 · 기술설계 · README 이미지
```

## 로컬에서 실행하기

**준비물:** Node.js 22 이상, Neon(또는 다른 Postgres) 데이터베이스, 카카오 디벨로퍼스 앱

```powershell
npm install
```

```powershell
Copy-Item .env.example .env.local
```

`.env.local`에 값을 채운 뒤 DB 표를 만들고 개발 서버를 켜요.

```powershell
npm run db:migrate
```

```powershell
npm run dev
```

http://localhost:3000 에 접속하면 시작 화면이 나와요. 로그인 없이 확인하려면 http://localhost:3000/m/demo 를 열어요.

카카오 로그인을 쓰려면 카카오 디벨로퍼스의 Redirect URI에 `http://localhost:3000/api/auth/callback/kakao`를 넣어야 해요.

| 환경 변수 | 설명 |
| --- | --- |
| `DATABASE_URL` | Postgres 연결 문자열 |
| `AUTH_SECRET` | Auth.js 비밀값 (`npx auth secret`으로 만들기) |
| `AUTH_KAKAO_ID` / `AUTH_KAKAO_SECRET` | 카카오 REST API 키와 Client Secret |
| `CRON_SECRET` | 크론 요청 확인용 값 |
| `KAKAO_ADMIN_KEY` | 카카오 연결 끊기 알림 확인용 어드민 키 |

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm test` | 단위 테스트 (Vitest) |
| `npm run lint` | 코드 검사 (ESLint) |
| `npm run build` | 배포용 빌드 |
| `npm run db:generate` | 스키마를 바꾼 뒤 마이그레이션 만들기 |
| `npm run db:studio` | DB 살펴보기 (Drizzle Studio) |

## 배포

`master`에 올리면 Vercel이 자동으로 배포해요. 환경 변수는 Vercel 프로젝트 설정에 넣고, 크론 일정은 [`vercel.json`](vercel.json)에 있어요(매일 서울 새벽 3시).

## 문서

| 문서 | 내용 |
| --- | --- |
| [기능정의서](docs/기능정의서.md) | 화면별 기능과 규칙 |
| [기술설계](docs/기술설계.md) | DB 구조, 서버 동작, 기술 선택 이유 |
| [개인정보 처리방침](https://unjedoem.vercel.app/privacy) | 받는 정보와 보관 기간 |
