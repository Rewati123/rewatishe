/**
 * MeetingRoom – Main meeting view that orchestrates all sub-components.
 *
 * Connects to MediaSoup server directly via WebSocket.
 * Uses Next.js API routes for DB persistence only.
 */

'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import useMeeting from '@/hooks/useMeeting';
import VideoGrid from './VideoGrid';
import MeetingControls from './MeetingControls';
import ChatPanel from './ChatPanel';
import ParticipantList from './ParticipantList';
import InviteParticipantsModal from './InviteParticipantsModal';
import CaptionDisplay from './CaptionDisplay';
import useCaptions from '@/hooks/useCaptions';
import useSupabaseCaptions from '@/hooks/useSupabaseCaptions';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, VideoIcon } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';

/**
 * @param {object} props
 * @param {string} props.meetingId     - Meeting UUID
 * @param {object} props.meeting       - Meeting data from DB
 * @param {object} props.profile       - Current user's profile
 * @param {string} props.accessToken   - Supabase access token
 */
export default function MeetingRoom({ meetingId, meeting, profile, accessToken }) {
  const router = useRouter();
  const [showChat, setShowChat] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [hasJoinedDB, setHasJoinedDB] = useState(false);
  const [dbChatMessages, setDbChatMessages] = useState([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const localCaptionHandlerRef = useRef(null);
  
  // Track mounting state to handle React Strict Mode double-mounting
  const isMountedRef = useRef(true);
  const hasJoinedRef = useRef(false);

  const {
    isConnected,
    isConnecting,
    error,
    localStream,
    localScreenTrack,
    isMuted,
    isVideoOff,
    isScreenSharing,
    peers,
    consumers,
    chatMessages,
    handRaises,
    speakingPeerIds,
    captions: mediasoupCaptions,
    connect,
    disconnect,
    startMedia,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    toggleHandRaise,
    sendChatMessage,
    sendCaption: sendMediasoupCaption,
  } = useMeeting({
    roomId: meeting?.room_id || meetingId,
    peerId: profile?.id,
    profile,
  });

  // Translation settings (must be called before useSupabaseCaptions)
  const {
    captionsEnabled,
    isRecognitionSupported,
    speechLanguage,
    translateEnabled,
    translateLanguage,
    toggleCaptions,
    changeSpeechLanguage,
    toggleTranslation,
    changeTranslateLanguage,
    translateText,
    speechLanguages,
    translateLanguages,
  } = useCaptions({
    canListen: isConnected && !isMuted,
    onTranscript: (text, isFinal, langCode) => {
      if (!text) return;
      if (!isConnected || isMuted) {
        console.log("[MeetingRoom] ⏭️ Ignoring transcript - disconnected or mic muted");
        return;
      }
      if (!localCaptionHandlerRef.current) {
        console.log("[MeetingRoom] ⏭️ Transcript received before caption handler ready");
        return;
      }

      console.log("[MeetingRoom] 🎙️ Forwarding transcript to handleLocalCaption", {
        isFinal,
        langCode,
        preview: text.substring(0, 30),
      });
      localCaptionHandlerRef.current(text, isFinal, langCode);
    },
  });

  // Supabase Broadcast for captions with auto-translation
  const {
    captions: supabaseCaptions,
    interimCaption,
    handleLocalCaption,
  } = useSupabaseCaptions({
    meetingId,
    roomId: meeting?.room_id || meetingId,
    peerId: profile?.id,
    speakerName: profile?.full_name,
    profile,
    enabled: true,
    roomCaptions: mediasoupCaptions,
    sendRoomCaption: sendMediasoupCaption,
    canSendLocalCaptions: isConnected && !isMuted,
    translateEnabled,
    translateLanguage,
    translateText,
  });

  useEffect(() => {
    localCaptionHandlerRef.current = handleLocalCaption;
  }, [handleLocalCaption]);

  // Keep a mutable ref of the latest peers list so realtime callbacks
  // always access the most up-to-date name/avatar without stale closures.
  const peersRef = useRef(peers);
  useEffect(() => {
    peersRef.current = peers;
  }, [peers]);

  /**
   * Resolve a sender profile:
   *  1. Local user — use profile prop directly.
   *  2. Another participant — look up in peersRef.
   *  3. Fallback — short ID placeholder.
   */
  const resolveProfile = useCallback(
    (senderId) => {
      if (senderId === profile?.id) {
        return {
          id: profile.id,
          full_name: profile.full_name || 'You',
          avatar_url: profile.avatar_url || null,
        };
      }
      const peer = peersRef.current.find((p) => p.peerId === senderId);
      if (peer?.profile) return peer.profile;
      return { id: senderId, full_name: `User ${senderId?.slice(0, 6) || '?'}`, avatar_url: null };
    },
    [profile],
  );

  // ---- Build meeting URL for sharing ----
  const meetingUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/co-work/${meeting?.room_id || meetingId}`
    : `/co-work/${meeting?.room_id || meetingId}`;

  // ---- Join meeting flow ----
  const handleJoin = useCallback(async () => {
    if (hasJoinedRef.current) return; // Already joined
    
    try {
      hasJoinedRef.current = true;
      
      // 1. Connect to MediaSoup server (WebSocket + transports)
      await connect();

      // 2. Start local media (mic + webcam) – each guarded by canProduce()
      await startMedia(true, true);

      // 3. Register participant in DB via API
      const res = await fetch('/api/meeting/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ meetingId }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to join meeting');
      }

      setHasJoinedDB(true);
    } catch (err) {
      console.error('[MeetingRoom] Join error:', err);
      toast.error(err.message || 'Failed to join meeting');
      hasJoinedRef.current = false; // Reset on error
    }
  }, [connect, startMedia, accessToken, meetingId]);

  // ---- Leave meeting ----
  const handleLeave = useCallback(async () => {
    try {
      disconnect();

      await fetch('/api/meeting/leave', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ meetingId }),
      });

      toast.success('You left the meeting');
      router.push('/');
    } catch (err) {
      console.error('[MeetingRoom] Leave error:', err);
      router.push('/');
    }
  }, [disconnect, accessToken, meetingId, router]);

  // ---- Persist chat messages to DB via Supabase ----
  const handleSendChat = useCallback(
    async (message) => {
      const trimmed = (message || '').trim();
      if (!trimmed) return;

      sendChatMessage(trimmed);

      const roomId = meeting?.room_id || meetingId;
      if (!meetingId || !profile?.id || !roomId) return;

      try {
        const { error } = await supabase.from('meeting_chat_messages').insert({
          meeting_id: meetingId,
          room_id: roomId,
          sender_id: profile.id,
          message_text: trimmed,
          message_type: 'text',
          metadata: null,
        });

        if (error) {
          console.warn('[MeetingRoom] Chat persist error (supabase):', error.message);
        }
      } catch (err) {
        console.warn('[MeetingRoom] Chat persist error (exception):', err);
      }
    },
    [sendChatMessage, meetingId, meeting?.room_id, profile?.id]
  );

  useEffect(() => {
    const roomId = meeting?.room_id || meetingId;
    if (!meetingId || !profile?.id || !roomId) return;

    let cancelled = false;

    /**
     * Convert a raw DB row → ChatPanel message shape.
     */
    const rowToMsg = (row, profileMap = {}) => ({
      id: row.id,
      peerId: row.sender_id,
      profile:
        resolveProfile(row.sender_id) ??
        profileMap[row.sender_id] ?? {
          id: row.sender_id,
          full_name: `User ${row.sender_id?.slice(0, 6) || '?'}`,
          avatar_url: null,
        },
      message: row.message_text,
      isLocal: row.sender_id === profile.id,
      timestamp: row.created_at || new Date().toISOString(),
    });

    // ── STEP 1: Subscribe FIRST (synchronously, before any await) ──────────
    // This ensures zero messages are missed while history is being fetched.
    const channel = supabase
      .channel(`meeting-chat:${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'meeting_chat_messages',
          filter: `room_id=eq.${roomId}`,
        },
        (payload) => {
          const row = payload.new;
          if (!row || row.is_deleted) return;
          console.log('[MeetingRoom] Realtime INSERT received:', row.id);

          setDbChatMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev; // de-duplicate
            return [...prev, rowToMsg(row)];
          });
        },
      )
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          console.log('[MeetingRoom] Realtime subscribed for room:', roomId);
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.error('[MeetingRoom] Realtime subscription error:', status, err);
        }
      });

    // ── STEP 2: Load message history AFTER subscribing ─────────────────────
    const loadHistory = async () => {
      try {
        const { data, error: fetchErr } = await supabase
          .from('meeting_chat_messages')
          .select('*')
          .eq('room_id', roomId)
          .eq('is_deleted', false)
          .order('created_at', { ascending: true });

        if (fetchErr) throw fetchErr;
        if (cancelled || !data) return;

        if (data.length === 0) {
          setDbChatMessages([]);
          return;
        }

        // Batch-fetch profiles for senders not in the current peer list
        const unknownIds = [
          ...new Set(
            data
              .map((r) => r.sender_id)
              .filter(
                (id) =>
                  id !== profile.id &&
                  !peersRef.current.some((p) => p.peerId === id),
              ),
          ),
        ];

        let profileMap = {};
        if (unknownIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, full_name, avatar_url')
            .in('id', unknownIds);
          (profiles || []).forEach((p) => {
            profileMap[p.id] = p;
          });
        }

        if (!cancelled) {
          setDbChatMessages(data.map((row) => rowToMsg(row, profileMap)));
        }
      } catch (err) {
        console.warn('[MeetingRoom] Failed to load chat history:', err?.message);
      }
    };

    loadHistory();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId, meeting?.room_id, profile?.id]);

  const mergedChatMessages = useMemo(() => {
    if (!dbChatMessages.length && !chatMessages.length) return [];
    if (!dbChatMessages.length) return chatMessages;
    if (!chatMessages.length) return dbChatMessages;

    const mapKey = (msg) =>
      `${msg.peerId || ''}:${msg.message}:${msg.timestamp || ''}`;

    const seen = new Set();
    const merged = [];

    [...chatMessages, ...dbChatMessages].forEach((msg) => {
      const key = mapKey(msg);
      if (seen.has(key)) return;
      seen.add(key);
      merged.push(msg);
    });

    return merged.sort((a, b) => {
      const at = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const bt = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return at - bt;
    });
  }, [chatMessages, dbChatMessages]);

  // ---- Auto-join on mount ----
  useEffect(() => {
    isMountedRef.current = true;
    
    // Auto-join if we have all required data
    if (meetingId && profile?.id && accessToken && !hasJoinedRef.current) {
      console.log('[MeetingRoom] Auto-joining meeting...');
      handleJoin();
    }

    return () => {
      isMountedRef.current = false;
      
      // Wait briefly to see if component remounts (React Strict Mode)
      // If it doesn't remount within 50ms, it's a real unmount
      setTimeout(() => {
        if (!isMountedRef.current) {
          console.log('[MeetingRoom] Component unmounted, disconnecting...');
          disconnect();
          hasJoinedRef.current = false;
        }
      }, 50);
    };
  }, [meetingId, profile?.id, accessToken, handleJoin, disconnect]);

  // ---- Loading state ----
  if (isConnecting) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 text-slate-900 gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <p className="text-gray-600">Connecting to meeting...</p>
      </div>
    );
  }

  // ---- Error state ----
  if (error && !isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 text-slate-900 gap-4">
        <AlertCircle className="h-10 w-10 text-red-600" />
        <h2 className="text-lg font-semibold">Connection Error</h2>
        <p className="text-sm text-gray-600 max-w-md text-center">{error}</p>
        <div className="flex gap-3 mt-2">
          <Button variant="outline" onClick={() => router.push('/')}>
            Go Back
          </Button>
          <Button onClick={handleJoin}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900">
      <div className="flex items-center justify-between px-4 py-3 bg-white/80 border-b border-slate-200 backdrop-blur">
        <div className="flex items-center gap-2">
          <VideoIcon className="h-5 w-5 text-primary" />
          <h1 className="text-sm font-semibold text-slate-900 truncate max-w-md">
            {meeting?.title || 'Meeting'}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>{peers.length + 1} participant{peers.length !== 0 ? 's' : ''}</span>
          {isConnected && (
            <span className="flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Connected
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 relative">
          <VideoGrid
            localStream={localStream}
            localScreenTrack={localScreenTrack}
            localProfile={profile}
            isMuted={isMuted}
            isVideoOff={isVideoOff}
            isScreenSharing={isScreenSharing}
            consumers={consumers}
            peers={peers}
            handRaises={handRaises}
            speakingPeerIds={speakingPeerIds}
          />

          {/* Caption overlay */}
          <CaptionDisplay
            captions={supabaseCaptions}
            enabled={captionsEnabled}
            showTranslation={translateEnabled}
            translateText={translateText}
            translateLanguage={translateLanguage}
          />
        </div>

        {/* Chat sidebar */}
        {showChat && (
          <ChatPanel
            messages={mergedChatMessages}
            onSendMessage={handleSendChat}
            onClose={() => setShowChat(false)}
            currentUserId={profile?.id}
          />
        )}

        {/* Participants sidebar */}
        {showParticipants && (
          <ParticipantList
            peers={peers}
            localProfile={profile}
            isLocalMuted={isMuted}
            isLocalVideoOff={isVideoOff}
            handRaises={handRaises}
            hostId={meeting?.host_id}
            onClose={() => setShowParticipants(false)}
          />
        )}
      </div>

      {/* Bottom controls */}
      <MeetingControls
        isMuted={isMuted}
        isVideoOff={isVideoOff}
        isScreenSharing={isScreenSharing}
        isHandRaised={handRaises.has(profile?.id)}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
        onStartScreenShare={startScreenShare}
        onStopScreenShare={stopScreenShare}
        onToggleHandRaise={toggleHandRaise}
        onLeave={handleLeave}
        onToggleChat={() => setShowChat((v) => !v)}
        onToggleParticipants={() => setShowParticipants((v) => !v)}
        showChat={showChat}
        showParticipants={showParticipants}
        meetingUrl={meetingUrl}
        meetingCode={meeting?.meeting_code}
        onInviteParticipants={() => setShowInviteModal(true)}
        // Caption controls
        captionsEnabled={captionsEnabled}
        onToggleCaptions={toggleCaptions}
        isRecognitionSupported={isRecognitionSupported}
        translateEnabled={translateEnabled}
        onToggleTranslation={toggleTranslation}
        speechLanguage={speechLanguage}
        onChangeSpeechLanguage={changeSpeechLanguage}
        translateLanguage={translateLanguage}
        onChangeTranslateLanguage={changeTranslateLanguage}
        speechLanguages={speechLanguages}
        translateLanguages={translateLanguages}
      />

      <InviteParticipantsModal
        open={showInviteModal}
        onOpenChange={setShowInviteModal}
        meetingId={meeting?.id || meetingId}
        roomId={meeting?.room_id || meetingId}
        existingInvitees={meeting?.invitees || []}
      />
    </div>
  );
}
