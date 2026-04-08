/**
 * POST /api/meeting/end
 *
 * End a meeting (host only).
 * Body: { meetingId }
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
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

    const result = await meetingsService.endMeeting(meetingId, user.id);

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data);
  } catch (error) {
    console.error("[api/meeting/end]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
