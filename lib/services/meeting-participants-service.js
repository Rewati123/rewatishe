/**
 * Meeting Participants Service
 *
 * Database operations for the `meeting_participants` table.
 */

import { supabaseAdmin } from "@/lib/supabase-admin";

export const participantsService = {
  /**
   * Add a participant to a meeting.
   * Uses upsert so re-joining updates timestamps instead of failing.
   * @param {string} meetingId
   * @param {string} userId
   * @param {object} [opts]
   * @param {boolean} [opts.isHost]
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  addParticipant: async (meetingId, userId, opts = {}) => {
    try {
      const { isHost = false } = opts;

      const { data, error } = await supabaseAdmin
        .from("meeting_participants")
        .upsert(
          {
            meeting_id: meetingId,
            user_id: userId,
            is_host: isHost,
            joined_at: new Date().toISOString(),
            left_at: null,
            is_muted: false,
            is_video_off: false,
          },
          { onConflict: "meeting_id,user_id" },
        )
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Remove (mark as left) a participant from a meeting.
   * @param {string} meetingId
   * @param {string} userId
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  removeParticipant: async (meetingId, userId) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("meeting_participants")
        .update({ left_at: new Date().toISOString() })
        .eq("meeting_id", meetingId)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * List active participants with their profiles.
   * @param {string} meetingId
   * @returns {Promise<{success: boolean, data?: object[], error?: string}>}
   */
  listParticipants: async (meetingId) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("meeting_participants")
        .select(
          `
          *,
          profile:profiles!meeting_participants_user_id_fkey (
            id, full_name, username, avatar_url, role, email, is_online
          )
        `,
        )
        .eq("meeting_id", meetingId)
        .is("left_at", null)
        .order("joined_at", { ascending: true });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Update participant media status.
   * @param {string} meetingId
   * @param {string} userId
   * @param {object} status
   * @param {boolean} [status.isMuted]
   * @param {boolean} [status.isVideoOff]
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  updateParticipantStatus: async (meetingId, userId, status) => {
    try {
      const update = {};
      if (status.isMuted !== undefined) update.is_muted = status.isMuted;
      if (status.isVideoOff !== undefined)
        update.is_video_off = status.isVideoOff;

      const { data, error } = await supabaseAdmin
        .from("meeting_participants")
        .update(update)
        .eq("meeting_id", meetingId)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Get the participant count for a meeting.
   * @param {string} meetingId
   * @returns {Promise<{success: boolean, data?: number, error?: string}>}
   */
  getParticipantCount: async (meetingId) => {
    try {
      const { count, error } = await supabaseAdmin
        .from("meeting_participants")
        .select("id", { count: "exact", head: true })
        .eq("meeting_id", meetingId)
        .is("left_at", null);

      if (error) throw error;
      return { success: true, data: count || 0 };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
};
