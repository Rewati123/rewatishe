/**
 * POST /api/meeting/create
 *
 * Create a new meeting. Requires Supabase auth.
 */

import { createClient } from "@supabase/supabase-js";
import { meetingsService } from "@/lib/services/meeting-service";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } },
);

export async function POST(request) {
  try {
    // 1. Validate auth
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

    // 2. Parse body
    const body = await request.json();

    // 3. Create meeting
    const result = await meetingsService.createMeeting(user.id, {
      title: body.title,
      description: body.description,
      scheduledAt: body.scheduledAt,
      timeZone: body.timeZone,
      maxParticipants: body.maxParticipants,
      isRecurring: body.isRecurring,
      repeat: body.repeat,
      invitees: body.invitees,
      meetingOptions: body.meetingOptions,
      securitySettings: body.securitySettings,
    });

    if (!result.success) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    return Response.json(result.data, { status: 201 });
  } catch (error) {
    console.error("[api/meeting/create]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
