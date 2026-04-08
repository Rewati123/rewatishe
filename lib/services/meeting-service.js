/**
 * Meetings Service
 *
 * Database operations for the `meetings` table.
 * Handles meeting CRUD operations with success/error responses.
 */

import { supabase } from "@/lib/supabase";

/**
 * Generate unique room_id (6 character code like "2j84yi")
 * Ensures at least 2 numbers for better room ID quality
 */
const generateRoomId = () => {
  const chars = "0123456789abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  let result = "";

  // Add 2 guaranteed numbers at random positions
  const positions = [
    Math.floor(Math.random() * 6),
    Math.floor(Math.random() * 6),
  ];

  for (let i = 0; i < 6; i++) {
    if (positions.includes(i)) {
      result += numbers.charAt(Math.floor(Math.random() * numbers.length));
    } else {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  }
  return result;
};

/**
 * Generate unique meeting code (5 character uppercase)
 */
const generateMeetingCode = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const meetingsService = {
  /**
   * Create a new meeting
   * @param {string} hostId - Profile ID of the host
   * @param {object} opts - Meeting options
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  createMeeting: async (hostId, opts = {}) => {
    try {
      const {
        title,
        description = null,
        scheduledAt = null,
        timeZone = null,
        maxParticipants = 100,
        isRecurring = false,
        repeat = null,
        invitees = [],
        meetingOptions = {},
        securitySettings = {},
      } = opts;

      if (!title) {
        return { success: false, error: "Meeting title is required" };
      }

      const roomId = generateRoomId();
      const meetingCode = generateMeetingCode();

      const { data, error } = await supabase
        .from("meetings")
        .insert({
          host_id: hostId,
          title,
          description,
          scheduled_at: scheduledAt,
          time_zone: timeZone,
          max_participants: maxParticipants,
          is_recurring: isRecurring,
          repeat,
          invitees,
          meeting_options: meetingOptions,
          security_settings: securitySettings,
          status: scheduledAt ? "scheduled" : "instant",
          room_id: roomId,
          meeting_code: meetingCode,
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
   * Get a meeting by ID, including host profile
   * @param {string} meetingId
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  getMeetingById: async (meetingId) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .select(
          `
          *,
          host:profiles!meetings_host_id_fkey (
            id, full_name, username, avatar_url, role, email
          )
        `,
        )
        .eq("id", meetingId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Get meeting by room_id
   * @param {string} roomId
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  getMeetingByRoomId: async (roomId) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .select(
          `
          *,
          host:profiles!meetings_host_id_fkey (
            id, full_name, username, avatar_url, role, email
          )
        `,
        )
        .eq("room_id", roomId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Get meeting by meeting_code (for joining via code)
   * @param {string} meetingCode
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  getMeetingByCode: async (meetingCode) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .select(
          `
          *,
          host:profiles!meetings_host_id_fkey (
            id, full_name, username, avatar_url, role, email
          )
        `,
        )
        .eq("meeting_code", meetingCode)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Start a meeting (set status to 'active')
   * @param {string} meetingId
   * @param {string} hostId - Verify the caller is the host
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  startMeeting: async (meetingId, hostId) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .update({
          status: "active",
          started_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", meetingId)
        .eq("host_id", hostId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * End a meeting
   * @param {string} meetingId
   * @param {string} hostId
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  endMeeting: async (meetingId, hostId) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .update({
          status: "ended",
          ended_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", meetingId)
        .eq("host_id", hostId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * List meetings for a user (as host)
   * @param {string} userId
   * @param {object} opts - Options (status, limit, offset)
   * @returns {Promise<{success: boolean, data?: object[], error?: string}>}
   */
  listUserMeetings: async (userId, opts = {}) => {
    try {
      const { status, limit = 20, offset = 0 } = opts;

      let query = supabase
        .from("meetings")
        .select("*")
        .eq("host_id", userId)
        .order("scheduled_at", { ascending: false, nullsFirst: false })
        .range(offset, offset + limit - 1);

      if (status) {
        query = query.eq("status", status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * List upcoming meetings (scheduled, not ended)
   * @param {string} userId
   * @param {number} limit
   * @returns {Promise<{success: boolean, data?: object[], error?: string}>}
   */
  listUpcomingMeetings: async (userId, limit = 10) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .select(
          `
          *,
          host:profiles!meetings_host_id_fkey (
            id, full_name, username, avatar_url
          )
        `,
        )
        .or(`host_id.eq.${userId},invitees.cs.[{"id":"${userId}"}]`)
        .in("status", ["scheduled", "active"])
        .order("scheduled_at", { ascending: true })
        .limit(limit);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Update meeting details
   * @param {string} meetingId
   * @param {string} hostId
   * @param {object} updates
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  updateMeeting: async (meetingId, hostId, updates) => {
    try {
      const { data, error } = await supabase
        .from("meetings")
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq("id", meetingId)
        .eq("host_id", hostId)
        .select("*")
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  /**
   * Delete a meeting (host only)
   * @param {string} meetingId
   * @param {string} hostId
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  deleteMeeting: async (meetingId, hostId) => {
    try {
      const { error } = await supabase
        .from("meetings")
        .delete()
        .eq("id", meetingId)
        .eq("host_id", hostId);

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
};
