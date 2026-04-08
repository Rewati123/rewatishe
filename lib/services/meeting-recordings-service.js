/**
 * Meeting Recordings Service
 *
 * Database operations for the `meeting_recordings` table.
 * Optional for MVP — actual recording logic depends on MediaSoup pipe / external service.
 */

import { supabaseAdmin } from "@/lib/supabase-admin";

/**
 * Create a recording record.
 * @param {string} meetingId
 * @param {object} opts
 * @param {string} [opts.recordingSid]
 * @param {string} opts.recordingUrl
 * @returns {Promise<object>}
 */
export async function createRecording(meetingId, opts = {}) {
  const { recordingSid = null, recordingUrl } = opts;

  if (!recordingUrl) throw new Error("Recording URL is required");

  const { data, error } = await supabaseAdmin
    .from("meeting_recordings")
    .insert({
      meeting_id: meetingId,
      recording_sid: recordingSid,
      recording_url: recordingUrl,
      status: "processing",
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/**
 * Update recording status.
 * @param {string} recordingId
 * @param {object} opts
 * @param {string} opts.status - 'processing' | 'available' | 'failed'
 * @param {number} [opts.durationSeconds]
 * @param {number} [opts.fileSizeBytes]
 * @returns {Promise<object>}
 */
export async function updateRecordingStatus(recordingId, opts = {}) {
  const { status, durationSeconds, fileSizeBytes } = opts;

  const update = { status, updated_at: new Date().toISOString() };
  if (durationSeconds !== undefined) update.duration_seconds = durationSeconds;
  if (fileSizeBytes !== undefined) update.file_size_bytes = fileSizeBytes;

  const { data, error } = await supabaseAdmin
    .from("meeting_recordings")
    .update(update)
    .eq("id", recordingId)
    .select("*")
    .single();

  if (error) throw error;
  return data;
}

/**
 * List recordings for a meeting.
 * @param {string} meetingId
 * @returns {Promise<object[]>}
 */
export async function getRecordings(meetingId) {
  const { data, error } = await supabaseAdmin
    .from("meeting_recordings")
    .select("*")
    .eq("meeting_id", meetingId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
}
