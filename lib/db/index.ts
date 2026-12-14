import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL이 설정되지 않았어요. .env.local을 확인하세요.");
  return drizzle(neon(url), { schema });
}

let instance: ReturnType<typeof createDb> | undefined;

// 환경 변수가 없어도 빌드는 되도록, DB 연결은 처음 쓸 때 만든다.
export function getDb() {
  instance ??= createDb();
  return instance;
}
