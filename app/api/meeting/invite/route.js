/**
 * POST /api/meeting/invite
 *
 * Host-only endpoint to update meeting invitees (used for in-call invites).
 * Body: { meetingId, invitees }
 */

import { supabaseAdmin } from "@/lib/supabase-admin";
import { meetingsService } from "@/lib/services/meeting-service";
import { resend } from "@/lib/resend";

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

    const body = await request.json();
    const { meetingId, invitees } = body || {};

    console.log(
      `[Invite API] Received request for meetingId: ${meetingId}, invitees count: ${invitees?.length}`,
    );

    if (!meetingId || !Array.isArray(invitees)) {
      return Response.json(
        { error: "meetingId and invitees array are required" },
        { status: 400 },
      );
    }

    const meetingResult = await meetingsService.getMeetingById(meetingId);
    if (!meetingResult.success) {
      return Response.json({ error: "Meeting not found" }, { status: 404 });
    }

    const meeting = meetingResult.data;
    if (meeting.host_id !== user.id) {
      return Response.json(
        { error: "Only the host can invite participants" },
        { status: 403 },
      );
    }

    const existingInvitees = Array.isArray(meeting.invitees)
      ? meeting.invitees
      : [];

    console.log(
      `[Invite API] Existing invitees count: ${existingInvitees.length}`,
    );

    const actualNewInvitees = invitees.filter((newInv) => {
      const email = newInv.email || "";
      const id = newInv.id || "";
      return !existingInvitees.some(
        (oldInv) =>
          (oldInv.id && oldInv.id === id) ||
          (oldInv.email && oldInv.email === email),
      );
    });

    console.log(
      `[Invite API] New invitees to email: ${actualNewInvitees.length}`,
    );

    const mergedInvitees = [...existingInvitees, ...actualNewInvitees];

    const updateResult = await meetingsService.updateMeeting(
      meetingId,
      user.id,
      {
        invitees: mergedInvitees,
      },
    );

    if (!updateResult.success) {
      return Response.json({ error: updateResult.error }, { status: 400 });
    }

    // Send emails to new invitees
    if (actualNewInvitees.length > 0) {
      console.log("[Invite API] Starting email sending process...");
      try {
        const origin =
          request.headers.get("origin") ||
          process.env.NEXT_PUBLIC_APP_URL ||
          "https://sheconomy.in";
        const meetingLink = `${origin}/co-work/${meeting.room_id}`;

        console.log(`[Invite API] Meeting link for emails: ${meetingLink}`);
        // Send emails in parallel but don't block the response
        Promise.all(
          actualNewInvitees.map(async (invitee) => {
            if (!invitee.email) return;

            try {
              await resend.emails.send({
                from: "SHEconomy <noreply@sheconomy.in>",
                to: invitee.email,
                subject: `Invitation: ${meeting.title || "Coworking Session"}`,
                html: `
                  <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                    <h2 style="color: #333;">You're invited!</h2>
                    <p style="font-size: 16px; color: #555;"><strong>${meeting.host?.full_name || "A host"}</strong> has invited you to a meeting on SHEconomy.</p>
                    
                    <div style="background: #f9fafb; padding: 24px; border-radius: 12px; margin: 24px 0; border: 1px solid #e5e7eb;">
                      <h3 style="margin-top: 0; margin-bottom: 8px; font-size: 18px;">${meeting.title || "Untitled Meeting"}</h3>
                      ${meeting.description ? `<p style="color: #666; margin-bottom: 16px;">${meeting.description}</p>` : ""}
                      
                      <div style="margin-top: 24px;">
                        <a href="${meetingLink}" style="display: inline-block; background: #000; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">Join Meeting</a>
                      </div>
                    </div>
                    
                    <p style="color: #888; font-size: 14px; margin-top: 24px;">
                      Or copy this link to join directly:<br>
                      <a href="${meetingLink}" style="color: #0066cc; word-break: break-all;">${meetingLink}</a>
                    </p>
                  </div>
                `,
              });
              console.log(`[Invite] Email sent to ${invitee.email}`);
            } catch (emailError) {
              console.error(
                `[Invite] Failed to send email to ${invitee.email}:`,
                emailError,
              );
            }
          }),
        ).catch((err) =>
          console.error("[Invite] Error in email sending block:", err),
        );
      } catch (err) {
        console.error("[Invite] Failed to initiate email sending:", err);
      }
    }

    return Response.json(updateResult.data, { status: 200 });
  } catch (error) {
    console.error("[api/meeting/invite]", error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
