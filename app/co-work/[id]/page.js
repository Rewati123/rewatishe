/**
 * /co-work/[id]  – Meeting Room Page
 *
 * Server component that fetches meeting data by room_id,
 * checks if user is invited (no passcode needed) or requires passcode verification.
 */

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import MeetingRoom from "@/components/meeting/MeetingRoom";
import PasscodeVerification from "@/components/meeting/PasscodeVerification";
import CoWorkAuthGate from "./CoWorkAuthGate";

export const metadata = {
  title: "Co-Work Room | SHEconomy",
};

export default async function CoWorkPage({ params, searchParams }) {
  const { id } = await params;
  const searchParamsData = await searchParams;
  const passcodeParam = searchParamsData?.passcode;
  const redirectQuery = new URLSearchParams(searchParamsData || {}).toString();
  const redirectPath = `/co-work/${id}${
    redirectQuery ? `?${redirectQuery}` : ""
  }`;

  const supabase = await createServerSupabaseClient();

  // Get authenticated user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return <CoWorkAuthGate redirectPath={redirectPath} />;
  }

  // Get session for access token
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return <CoWorkAuthGate redirectPath={redirectPath} />;
  }

  // Fetch meeting data by room_id
  const { data: meeting, error: meetingError } = await supabase
    .from("meetings")
    .select(
      `
      *,
      host:profiles!meetings_host_id_fkey (
        id, full_name, username, avatar_url, role, email
      )
    `,
    )
    .eq("room_id", id)
    .single();

  if (meetingError || !meeting) {
    const commonSelect = `
        *,
        host:profiles!meetings_host_id_fkey (
          id, full_name, username, avatar_url, role, email
        )
      `;

    // Try looking up by meeting primary ID
    const { data: meetingById } = await supabase
      .from("meetings")
      .select(commonSelect)
      .eq("id", id)
      .single();

    if (meetingById) {
      redirect(`/co-work/${meetingById.room_id}`);
    }

    // Try looking up by meeting_code (e.g. TQDRA)
    const code = String(id || "").trim();

    if (code) {
      const { data: meetingByCode } = await supabase
        .from("meetings")
        .select(commonSelect)
        .eq("meeting_code", code.toUpperCase())
        .single();

      if (meetingByCode) {
        redirect(`/co-work/${meetingByCode.room_id}`);
      }
    }

    redirect("/");
  }

  // Fetch user profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, username, avatar_url, role, email")
    .eq("id", user.id)
    .single();

  // Check if user is the host
  const isHost = meeting.host_id === user.id;

  // Check if user is in the invitees list
  const invitees = meeting.invitees || [];
  const isInvited = invitees.some(
    (inv) => inv.id === user.id || inv.email === profile?.email,
  );

  // Parse security settings
  let securitySettings = {};
  try {
    securitySettings =
      typeof meeting.security_settings === "string"
        ? JSON.parse(meeting.security_settings)
        : meeting.security_settings || {};
  } catch (e) {
    securitySettings = {};
  }

  const passcode = securitySettings?.passcode;
  const requiresPasscode = passcode && !isHost && !isInvited;

  // If passcode is required and not provided or incorrect
  if (requiresPasscode) {
    if (!passcodeParam) {
      // Show passcode input form
      return (
        <PasscodeVerification meeting={meeting} roomId={id} profile={profile} />
      );
    }

    // Verify passcode
    if (passcodeParam !== passcode) {
      return (
        <PasscodeVerification
          meeting={meeting}
          roomId={id}
          profile={profile}
          error="Invalid passcode. Please try again."
        />
      );
    }
  }

  return (
    <MeetingRoom
      meetingId={meeting.id}
      meeting={meeting}
      profile={profile}
      accessToken={session.access_token}
    />
  );
}
