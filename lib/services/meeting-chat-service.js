/**
 * Meeting Chat Service
 *
 * Database operations for the `meeting_chat_messages` table.
 * Partitioned by room_id – every message belongs to a room.
 * Real-time delivery is via Supabase Realtime; this service persists & fetches.
 */

import { supabaseAdmin } from "@/lib/supabase-admin";

/**
 * Enrich raw DB rows with sender profile info.
 * Fetches profiles for all unique sender_ids in one query.
 * @param {object[]} rows - raw DB rows
 * @returns {Promise<object[]>}
 */
async function enrichWithProfiles(rows) {
  if (!rows || rows.length === 0) return rows;

  const senderIds = [...new Set(rows.map((r) => r.sender_id).filter(Boolean))];

  const { data: profiles } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, avatar_url")
    .in("id", senderIds);

  const profileMap = {};
  (profiles || []).forEach((p) => {
    profileMap[p.id] = p;
  });

  return rows.map((row) => ({
    ...row,
    sender: profileMap[row.sender_id] || {
      id: row.sender_id,
      full_name: "Participant",
      avatar_url: null,
    },
  }));
}

export const chatService = {
  /**
   * Save a chat message to the database.
   * @param {string} meetingId
   * @param {string} senderId - auth.users.id
   * @param {string} messageText
   * @param {object} [opts]
   * @param {string} [opts.roomId]      - room_id (required for room-scoped chat)
   * @param {string} [opts.messageType]
   * @param {object} [opts.metadata]
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  saveMessage: async (meetingId, senderId, messageText, opts = {}) => {
    try {
      const { roomId, messageType = "text", metadata = {} } = opts;

      if (!messageText || messageText.trim().length === 0) {
        return { success: false, error: "Message text cannot be empty" };
      }

      const { data, error } = await supabaseAdmin
        .from("meeting_chat_messages")
        .insert({
          meeting_id: meetingId,
          room_id: roomId || null,
          sender_id: senderId,
          message_text: messageText.trim(),
          message_type: messageType,
          metadata,
        })
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Fetch chat messages for a meeting, enriched with sender profiles.
   * @param {string} meetingId
   * @param {object} [opts]
   * @param {number} [opts.limit]
   * @param {number} [opts.offset]
   * @returns {Promise<{success: boolean, data?: object[], error?: string}>}
   */
  fetchMessages: async (meetingId, opts = {}) => {
    try {
      const { limit = 100, offset = 0 } = opts;

      const { data, error } = await supabaseAdmin
        .from("meeting_chat_messages")
        .select("*")
        .eq("meeting_id", meetingId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      const enriched = await enrichWithProfiles(data || []);
      return { success: true, data: enriched };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Fetch chat messages scoped to a room_id, enriched with sender profiles.
   * This is the primary method for room-based chat.
   * @param {string} roomId
   * @param {object} [opts]
   * @param {number} [opts.limit]
   * @param {number} [opts.offset]
   * @returns {Promise<{success: boolean, data?: object[], error?: string}>}
   */
  fetchMessagesByRoomId: async (roomId, opts = {}) => {
    try {
      const { limit = 100, offset = 0 } = opts;

      const { data, error } = await supabaseAdmin
        .from("meeting_chat_messages")
        .select("*")
        .eq("room_id", roomId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      const enriched = await enrichWithProfiles(data || []);
      return { success: true, data: enriched };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete (soft) a chat message.
   * Only the sender can delete their own message.
   * @param {string} messageId
   * @param {string} senderId
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  deleteMessage: async (messageId, senderId) => {
    try {
      const { data, error } = await supabaseAdmin
        .from("meeting_chat_messages")
        .update({
          is_deleted: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", messageId)
        .eq("sender_id", senderId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
};
