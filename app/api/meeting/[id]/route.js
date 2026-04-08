/**
 * GET /api/meeting/[id]
 *
 * Fetch a meeting by ID with participants.
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
import { meetingsService } from "@/lib/services/meeting-service";
import { participantsService } from "@/lib/services/meeting-participants-service";

export async function GET(request, { params }) {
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

    const { id } = await params;
    const meetingResult = await meetingsService.getMeetingById(id);

    if (!meetingResult.success) {
      return Response.json({ error: "Meeting not found" }, { status: 404 });
    }

    const participantsResult = await participantsService.listParticipants(id);
    const participants = participantsResult.success
      ? participantsResult.data
      : [];

    return Response.json({ meeting: meetingResult.data, participants });
  } catch (error) {
    console.error("[api/meeting/[id]]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
