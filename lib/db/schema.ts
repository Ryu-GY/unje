import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

// ---------- Auth.js (카카오 로그인) ----------
// 카카오 회원번호는 account.providerAccountId에, 닉네임과 프로필 사진은 user.name / user.image에 들어간다.

export const users = pgTable("user", {
  id: id(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

// ---------- 언제됨 ----------

export const slotEnum = pgEnum("slot", ["am", "pm", "all_day"]);
export const pollStatusEnum = pgEnum("poll_status", ["open", "confirmed", "closed"]);

export const meetings = pgTable("meeting", {
  // 링크에 들어가는 ID라 추측하기 어려운 10자리 문자열을 쓴다 (lib/ids.ts).
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  hostUserId: text("host_user_id")
    .notNull()
    .references(() => users.id),
  confirmedDate: date("confirmed_date"),
  confirmedSlot: slotEnum("confirmed_slot"),
  confirmedChanged: boolean("confirmed_changed").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const participants = pgTable(
  "participant",
  {
    id: id(),
    meetingId: text("meeting_id")
      .notNull()
      .references(() => meetings.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    displayName: text("display_name").notNull(),
    color: text("color").notNull(),
    inputDone: boolean("input_done").default(false).notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("participant_meeting_user").on(t.meetingId, t.userId),
    uniqueIndex("participant_meeting_name").on(t.meetingId, t.displayName),
  ],
);

export const availability = pgTable(
  "availability",
  {
    participantId: text("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    slot: slotEnum("slot").notNull(),
  },
  (t) => [primaryKey({ columns: [t.participantId, t.date] })],
);

export const polls = pgTable("poll", {
  id: id(),
  meetingId: text("meeting_id")
    .notNull()
    .references(() => meetings.id, { onDelete: "cascade" }),
  deadline: timestamp("deadline", { withTimezone: true }).notNull(),
  status: pollStatusEnum("status").default("open").notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

export const pollOptions = pgTable("poll_option", {
  id: id(),
  pollId: text("poll_id")
    .notNull()
    .references(() => polls.id, { onDelete: "cascade" }),
  date: date("date").notNull(),
  slot: slotEnum("slot").notNull(),
});

export const votes = pgTable(
  "vote",
  {
    optionId: text("option_id")
      .notNull()
      .references(() => pollOptions.id, { onDelete: "cascade" }),
    participantId: text("participant_id")
      .notNull()
      .references(() => participants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.optionId, t.participantId] })],
);
