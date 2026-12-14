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
}));
