import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as schema from "@/lib/db/schema";

const holder = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ getDb: () => holder.db }));

import { finalizeDuePolls } from "@/lib/polls";

const { users, meetings, participants, polls, pollOptions, votes } = schema;
let client: PGlite;
let db: ReturnType<typeof drizzle<typeof schema>>;

const poll = async () => (await db.select().from(polls).where(eq(polls.id, "p")))[0];
const meeting = async () => (await db.select().from(meetings).where(eq(meetings.id, "m")))[0];

beforeEach(async () => {
  client = new PGlite();
  db = drizzle(client, { schema });
  holder.db = db;
  await migrate(db, { migrationsFolder: "drizzle" });
  await db.insert(users).values({ id: "u" });
  await db.insert(meetings).values({
    id: "m",
    name: "모임",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    hostUserId: "u",
  });
  await db
    .insert(participants)
    .values({ id: "me", meetingId: "m", userId: "u", displayName: "나", color: "red" });
  await db.insert(polls).values({ id: "p", meetingId: "m", deadline: new Date("2020-01-01") });
  await db.insert(pollOptions).values([
    { id: "a", pollId: "p", date: "2027-01-10", slot: "am" },
    { id: "b", pollId: "p", date: "2027-01-12", slot: "pm" },
  ]);
  return () => client.close();
}, 30_000);

describe("finalizeDuePolls", () => {
  it("마감된 투표를 닫고 최다 득표 날짜로 확정한다", async () => {
    await db.insert(votes).values({ optionId: "b", participantId: "me" });
    await finalizeDuePolls("m");
    expect((await poll()).status).toBe("confirmed");
    expect((await poll()).closedAt).not.toBeNull();
    expect(await meeting()).toMatchObject({ confirmedDate: "2027-01-12", confirmedSlot: "pm" });
  });

  it("표가 없으면 확정 없이 닫는다", async () => {
    await finalizeDuePolls("m");
    expect((await poll()).status).toBe("closed");
    expect((await meeting()).confirmedDate).toBeNull();
  });

  it("날짜 저장이 실패하면 투표도 열린 채로 남고, 다시 부르면 확정된다", async () => {
    await db.insert(votes).values({ optionId: "b", participantId: "me" });
    await client.exec(`
      create function boom() returns trigger language plpgsql as $$ begin raise exception 'boom'; end $$;
      create trigger boom before update on meeting for each row execute function boom();
    `);
    await expect(finalizeDuePolls("m")).rejects.toThrow();
    expect((await poll()).status).toBe("open");

    await client.exec("drop trigger boom on meeting");
    await finalizeDuePolls("m");
    expect((await poll()).status).toBe("confirmed");
    expect((await meeting()).confirmedDate).toBe("2027-01-12");
  });

  it("동시에 두 번 불려도 결과가 같다", async () => {
    await db.insert(votes).values({ optionId: "b", participantId: "me" });
    await Promise.all([finalizeDuePolls("m"), finalizeDuePolls("m")]);
    expect((await poll()).status).toBe("confirmed");
    expect((await meeting()).confirmedDate).toBe("2027-01-12");
  });
});
