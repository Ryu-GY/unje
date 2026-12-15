import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth from "next-auth";
import Kakao from "next-auth/providers/kakao";
import { getDb } from "./db";
import { accounts, sessions, users, verificationTokens } from "./db/schema";

// AUTH_SECRET, AUTH_KAKAO_ID, AUTH_KAKAO_SECRET 환경 변수를 Auth.js가 알아서 읽는다.
export const { handlers, auth, signIn, signOut } = NextAuth(() => ({
  adapter: DrizzleAdapter(getDb(), {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
    verificationTokensTable: verificationTokens,
  }),
  providers: [Kakao],
  session: { strategy: "database" },
  // 로그인 취소·실패 때 영어 기본 화면 대신 우리 화면으로 보낸다
  pages: { signIn: "/login-error", error: "/login-error" },
  callbacks: {
    // 기본 세션에는 사용자 id가 없어서 넣어 준다. 모임 참여자를 찾을 때 쓴다.
    session({ session, user }) {
      session.user.id = user.id;
      return session;
    },
  },
}));
