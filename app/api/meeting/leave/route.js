/**
 * POST /api/meeting/leave
 *
 * Mark the authenticated user as having left the meeting.
 * Body: { meetingId }
 */

import { createClient } from "@supabase/supabase-js";
import { participantsService } from "@/lib/services/meeting-participants-service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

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
    } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { meetingId } = await request.json();

    if (!meetingId) {
      return Response.json({ error: "meetingId is required" }, { status: 400 });
    }

    const result = await participantsService.removeParticipant(
      meetingId,
      user.id,
    );

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data);
  } catch (error) {
    console.error("[api/meeting/leave]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
