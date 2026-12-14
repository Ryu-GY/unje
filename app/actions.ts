"use server";

import { redirect } from "next/navigation";
import { auth, signIn, signOut } from "@/lib/auth";
import type { Slot } from "@/lib/availability";
import { createMeeting, deleteMeeting, joinMeeting, leaveMeeting, saveMyAvailability } from "@/lib/meetings";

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
