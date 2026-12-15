"use server";

import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/lib/auth";
import type { Slot } from "@/lib/availability";
import {
  createMeeting,
  deleteMeeting,
  joinMeeting,
  leaveMeeting,
  removeParticipant,
  saveMyAvailability,
  updateMeeting,
} from "@/lib/meetings";
import { addPollOption, changeConfirmed, closePollNow, openPoll, setVote } from "@/lib/polls";

export type FormState = { error: string } | undefined;

export async function signInWithKakao(redirectTo: string) {
  await signIn("kakao", { redirectTo });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function createMeetingAction(_prev: FormState, form: FormData): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };

  const result = await createMeeting({
    userId,
    hostName: String(form.get("hostName") ?? ""),
    name: String(form.get("name") ?? ""),
    startDate: String(form.get("startDate") ?? ""),
    endDate: String(form.get("endDate") ?? ""),
  });
  if (!result.ok) return { error: result.error };
  redirect(`/m/${result.value}?new=1`);
}

export async function joinMeetingAction(meetingId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };

  const result = await joinMeeting({ meetingId, userId, displayName: String(form.get("displayName") ?? "") });
  if (!result.ok) return { error: result.error };
  redirect(`/m/${meetingId}`);
}

export async function deleteMeetingAction(meetingId: string): Promise<FormState> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  const result = await deleteMeeting(meetingId, userId);
  if (!result.ok) return { error: result.error };
  redirect("/");
}

export async function leaveMeetingAction(meetingId: string): Promise<FormState> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  const result = await leaveMeeting(meetingId, userId);
  if (!result.ok) return { error: result.error };
  redirect("/");
}

export async function saveAvailabilityAction(meetingId: string, marks: Record<string, Slot>): Promise<FormState> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  const result = await saveMyAvailability(meetingId, userId, marks);
  if (!result.ok) return { error: result.error };
}

async function asUser(run: (userId: string) => Promise<{ ok: true } | { ok: false; error: string }>): Promise<FormState> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  const result = await run(userId);
  if (!result.ok) return { error: result.error };
}

export async function openPollAction(
  meetingId: string,
  input: { options: { date: string; slot: Slot }[]; deadline: string },
) {
  return asUser((uid) => openPoll(meetingId, uid, input));
}

/** 성공하면 새 후보 id를 돌려준다. 화면에 임시로 넣은 후보를 진짜 id로 바꿔야 바로 투표할 수 있다. */
export async function addPollOptionAction(
  meetingId: string,
  date: string,
  slot: Slot,
): Promise<{ error: string } | { id: string }> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: "로그인이 풀렸어요. 다시 로그인해 주세요." };
  const r = await addPollOption(meetingId, userId, date, slot);
  return r.ok ? { id: r.id } : { error: r.error };
}

export async function setVoteAction(meetingId: string, optionId: string, on: boolean) {
  return asUser((uid) => setVote(meetingId, uid, optionId, on));
}

export async function closePollAction(meetingId: string) {
  return asUser((uid) => closePollNow(meetingId, uid));
}

export async function changeConfirmedAction(meetingId: string, optionId: string) {
  return asUser((uid) => changeConfirmed(meetingId, uid, optionId));
}

export async function updateMeetingAction(meetingId: string, input: { name: string; startDate: string; endDate: string }) {
  return asUser(async (uid) => {
    const r = await updateMeeting(meetingId, uid, input);
    return r.ok ? { ok: true } : r;
  });
}

export async function removeParticipantAction(meetingId: string, participantId: string) {
  return asUser(async (uid) => {
    const r = await removeParticipant(meetingId, uid, participantId);
    return r.ok ? { ok: true } : r;
  });
}
