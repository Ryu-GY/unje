# 언제됨 (Unje)

친구들이 되는 날을 달력 하나에 같이 칠하고, 겹치는 날 중에서 투표로 약속을 잡는 웹 앱.

- 기능정의서: [docs/기능정의서.md](docs/기능정의서.md)
- 기술 설계: [docs/기술설계.md](docs/기술설계.md)

## 시작하기

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run db:generate && npm run db:migrate
npm run dev
```

| 명령 | 하는 일 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm test` | 단위 테스트 (Vitest) |
| `npm run build` | 프로덕션 빌드 |
| `npm run db:studio` | DB 살펴보기 (Drizzle Studio) |
