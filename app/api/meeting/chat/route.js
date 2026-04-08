/**
 * POST /api/meeting/chat
 *
 * Persist a chat message to the database.
 * Real-time delivery happens via WebSocket on the MediaSoup server.
 * Body: { meetingId, message, messageType?, metadata? }
 */

import { createClient } from "@supabase/supabase-js";
import { chatService } from "@/lib/services/meeting-chat-service";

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

    const { meetingId, message, messageType, metadata } = await request.json();

    if (!meetingId || !message) {
      return Response.json(
        { error: "meetingId and message are required" },
        { status: 400 },
      );
    }

    const result = await chatService.saveMessage(meetingId, user.id, message, {
      messageType,
      metadata,
    });

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data, { status: 201 });
  } catch (error) {
    console.error("[api/meeting/chat]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
