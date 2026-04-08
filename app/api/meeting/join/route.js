/**
 * POST /api/meeting/join
 *
 * Add the authenticated user as a participant.
 * Body: { meetingId }
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
import { participantsService } from "@/lib/services/meeting-participants-service";
import { meetingsService } from "@/lib/services/meeting-service";

export async function POST(request) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace("Bearer ", "");

    if (!token) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      data: { user },
      error: authError,
    } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { meetingId } = await request.json();

    if (!meetingId) {
      return Response.json({ error: "meetingId is required" }, { status: 400 });
    }

    // Verify meeting exists and is not ended
    const meetingResult = await meetingsService.getMeetingById(meetingId);
    if (!meetingResult.success) {
      return Response.json({ error: "Meeting not found" }, { status: 404 });
    }

    const meeting = meetingResult.data;
    if (meeting.status === "ended") {
      return Response.json({ error: "Meeting has ended" }, { status: 400 });
    }

    const isHost = meeting.host_id === user.id;
    const participantResult = await participantsService.addParticipant(
      meetingId,
      user.id,
      { isHost },
    );

    if (!participantResult.success) {
      return Response.json({ error: participantResult.error }, { status: 400 });
    }

    return Response.json(participantResult.data);
  } catch (error) {
    console.error("[api/meeting/join]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
