/**
 * GET /api/meeting/[id]/chat
 *
 * Fetch chat messages for a meeting.
 * Query params: ?limit=50&offset=0
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
import { chatService } from "@/lib/services/meeting-chat-service";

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
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get("limit") || "50", 10);
    const offset = parseInt(url.searchParams.get("offset") || "0", 10);

    const result = await chatService.fetchMessages(id, { limit, offset });

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json({ messages: result.data });
  } catch (error) {
    console.error("[api/meeting/[id]/chat]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
