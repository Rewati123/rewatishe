/**
 * useSupabaseCaptions Hook
 *
 * Uses Supabase Realtime Broadcast for caption synchronization.
 * No database tables required - pure broadcast channel.
 *
 * Aligned with React Native useLiveCaptions implementation.
 */

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const CAPTION_EXPIRY_MS = 8000;
const MAX_CAPTIONS = 20;

/**
 * @param {Object} opts
 * @param {string} opts.meetingId - Meeting ID (optional, uses roomId if not provided)
 * @param {string} opts.roomId - Room ID for the channel
 * @param {string} opts.peerId - Current user's peer ID
 * @param {string} opts.speakerName - Display name for captions
 * @param {boolean} opts.enabled - Whether captions are enabled
 * @param {Array} opts.roomCaptions - Captions from mediasoup (optional)
 * @param {Function} opts.sendRoomCaption - Function to send via mediasoup (optional)
 * @param {boolean} opts.canSendLocalCaptions - Whether local transcripts are allowed to send
 * @param {boolean} opts.translateEnabled - Whether to auto-translate captions
 * @param {string} opts.translateLanguage - Target language for translation
 * @param {Function} opts.translateText - Translation function from useCaptions
 */
export default function useSupabaseCaptions({
  meetingId,
  roomId,
  peerId,
  speakerName,
  profile,
  enabled = true,
  roomCaptions,
  sendRoomCaption,
  canSendLocalCaptions = true,
  translateEnabled = false,
  translateLanguage = "en",
  translateText,
}) {
  const [captions, setCaptions] = useState([]);
  const [interimCaption, setInterimCaption] = useState("");

  // Derive speakerName from profile if not provided
  const displayName = speakerName || profile?.full_name || "User";

  // Refs for stable closures
  const peerIdRef = useRef(peerId);
  const speakerNameRef = useRef(displayName);
  const sendRoomCaptionRef = useRef(sendRoomCaption);
  const channelRef = useRef(null);
  const processedKeysRef = useRef(new Set());
  const translateEnabledRef = useRef(translateEnabled);
  const translateLanguageRef = useRef(translateLanguage);
  const translateTextRef = useRef(translateText);
  const canSendLocalCaptionsRef = useRef(canSendLocalCaptions);

  useEffect(() => {
    peerIdRef.current = peerId;
  }, [peerId]);
  useEffect(() => {
    speakerNameRef.current = displayName;
  }, [displayName]);
  useEffect(() => {
    sendRoomCaptionRef.current = sendRoomCaption;
  }, [sendRoomCaption]);
  useEffect(() => {
    translateEnabledRef.current = translateEnabled;
  }, [translateEnabled]);
  useEffect(() => {
    translateLanguageRef.current = translateLanguage;
  }, [translateLanguage]);
  useEffect(() => {
    translateTextRef.current = translateText;
  }, [translateText]);
  useEffect(() => {
    canSendLocalCaptionsRef.current = canSendLocalCaptions;
  }, [canSendLocalCaptions]);

  // Auto-expire old captions
  useEffect(() => {
    if (!enabled) return;

    const interval = setInterval(() => {
      const now = Date.now();
      setCaptions((prev) =>
        prev.filter((c) => now - c.timestamp < CAPTION_EXPIRY_MS),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [enabled]);

  // Broadcast caption via Supabase Realtime
  const broadcastCaption = useCallback(
    async (text, langCode = "en", isFinal = true) => {
      if (!channelRef.current || !text?.trim()) {
        console.warn(
          "[useSupabaseCaptions] ❌ Cannot broadcast - channel not ready or empty text",
        );
        return;
      }

      try {
        console.log(
          "[useSupabaseCaptions] 📡 Broadcasting caption:",
          text.substring(0, 30),
          `(final: ${isFinal}, lang: ${langCode}, peer: ${peerIdRef.current.substring(0, 8)})`,
        );

        await channelRef.current.send({
          type: "broadcast",
          event: "caption",
          payload: {
            peerId: peerIdRef.current,
            speakerName: speakerNameRef.current,
            text: text.trim(),
            langCode,
            timestamp: Date.now(),
            isFinal,
          },
        });

        console.log("[useSupabaseCaptions] ✅ Broadcast sent successfully");
      } catch (err) {
        console.error("[useSupabaseCaptions] ❌ Broadcast failed:", err);
      }
    },
    [],
  );

  // Handle local speech recognition result (main entry point)
  const handleLocalCaption = useCallback(
    async (text, isFinal = true, langCode = "en") => {
      if (!canSendLocalCaptionsRef.current) {
        console.log(
          "[useSupabaseCaptions] ⏭️ Ignoring local transcript - local send is disabled",
        );
        return;
      }

      const normalized = text?.trim();
      if (!normalized) {
        console.log("[useSupabaseCaptions] ⚠️ Empty caption text, skipping");
        return;
      }

      console.log(
        "[useSupabaseCaptions] 🎤 Speech detected:",
        normalized.substring(0, 50),
        `(final: ${isFinal}, lang: ${langCode})`,
      );

      // Create/update caption (both interim and final)
      const newCaption = {
        id: isFinal
          ? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
          : `local-interim-${peerIdRef.current}`,
        peerId: peerIdRef.current,
        displayName: speakerNameRef.current,
        speakerName: speakerNameRef.current,
        sourceLang: langCode,
        language: langCode,
        text: normalized,
        isLocal: true,
        timestamp: Date.now(),
        isFinal,
      };

      console.log(
        `[useSupabaseCaptions] ➕ ${isFinal ? "Adding final" : "Updating interim"} caption to state`,
      );

      setCaptions((prev) => {
        if (!isFinal) {
          // Update or add interim caption
          const existingIdx = prev.findIndex(
            (c) => c.peerId === peerIdRef.current && !c.isFinal,
          );

          if (existingIdx >= 0) {
            const updated = [...prev];
            updated[existingIdx] = newCaption;
            return updated;
          }

          return [...prev, newCaption];
        }

        // Final caption - remove interim and add final
        const filtered = prev.filter(
          (c) => !(c.peerId === peerIdRef.current && !c.isFinal),
        );
        return [...filtered.slice(-(MAX_CAPTIONS - 1)), newCaption];
      });

      // Broadcast via Supabase (both interim and final)
      console.log(
        `[useSupabaseCaptions] 🚀 Broadcasting ${isFinal ? "final" : "interim"} caption...`,
      );
      await broadcastCaption(normalized, langCode, isFinal);

      // Also send via mediasoup if available
      if (sendRoomCaptionRef.current) {
        console.log("[useSupabaseCaptions] 📤 Also sending via mediasoup...");
        sendRoomCaptionRef.current(normalized, isFinal, langCode);
      }
    },
    [broadcastCaption],
  );

  // Supabase Realtime subscription
  useEffect(() => {
    if (!enabled || !roomId) {
      console.log(
        "[useSupabaseCaptions] ⚠️ Not subscribing - enabled:",
        enabled,
        "roomId:",
        roomId,
      );
      return;
    }

    const channelName = `captions:${meetingId?.trim() || roomId}`;
    console.log(
      "[useSupabaseCaptions] 🔌 Setting up subscription to channel:",
      channelName,
    );

    const channel = supabase.channel(channelName, {
      config: { broadcast: { self: false } },
    });

    channel.on("broadcast", { event: "caption" }, async (payload) => {
      console.log("[useSupabaseCaptions] 📨 Broadcast message received:", {
        localPeer: peerIdRef.current?.substring?.(0, 8),
        peerId: payload?.payload?.peerId?.substring(0, 8),
        speakerName: payload?.payload?.speakerName,
        text: payload?.payload?.text?.substring(0, 30),
        isFinal: payload?.payload?.isFinal,
      });

      const data = payload?.payload;
      if (!data?.text?.trim()) {
        console.warn("[useSupabaseCaptions] ⚠️ Empty caption text in payload");
        return;
      }

      // Skip our own captions
      if (data.peerId === peerIdRef.current) {
        console.log("[useSupabaseCaptions] ⏭️ Skipping own caption");
        return;
      }

      const sourceLang = data.langCode || "en";
      const targetLang = translateLanguageRef.current;

      // ✅ FIX: Only translate FINAL captions.
      // Interim captions fire on every partial word — translating them hammers
      // the API on every keystroke. Wait until the sentence is complete.
      let translatedText;
      if (
        data.isFinal !== false &&
        translateEnabledRef.current &&
        translateTextRef.current &&
        sourceLang !== targetLang
      ) {
        console.log(
          `[useSupabaseCaptions] 🌐 Translating final caption: "${data.text.substring(0, 40)}" (${sourceLang} → ${targetLang})`,
        );
        try {
          translatedText = await translateTextRef.current(
            data.text,
            sourceLang,
            true, // isFinal — passed so useCaptions can also guard
          );
          console.log(
            `[useSupabaseCaptions] ✅ Translation result: "${translatedText?.substring(0, 40)}"`,
          );
        } catch (err) {
          console.warn(
            "[useSupabaseCaptions] ❌ Translation failed:",
            err.message,
          );
        }
      } else if (data.isFinal === false) {
        console.log(
          "[useSupabaseCaptions] ⏭️ Skipping translation for interim caption",
        );
      }

      const newCaption = {
        id: data.isFinal
          ? `remote-${data.peerId}-${data.timestamp}-${Math.random().toString(36).slice(2)}`
          : `remote-interim-${data.peerId}`,
        peerId: data.peerId || "",
        displayName:
          data.speakerName ||
          data.displayName ||
          (data.peerId ? data.peerId.slice(0, 8) : "Participant"),
        speakerName:
          data.speakerName ||
          data.displayName ||
          (data.peerId ? data.peerId.slice(0, 8) : "Participant"),
        sourceLang,
        language: sourceLang,
        text: data.text.trim(),
        translatedText,
        isLocal: false,
        timestamp: data.timestamp || Date.now(),
        isFinal: data.isFinal !== false,
      };

      console.log(
        `[useSupabaseCaptions] ➕ ${data.isFinal ? "Adding final" : "Updating interim"} remote caption:`,
        newCaption.text.substring(0, 30),
        translatedText
          ? `(translated: ${translatedText.substring(0, 20)})`
          : "(no translation)",
      );
      console.log(
        `[useSupabaseCaptions] 📥 Receiver ${peerIdRef.current?.substring?.(0, 8)} accepted caption from ${data.peerId?.substring?.(0, 8)} (${newCaption.displayName})`,
      );

      setCaptions((prev) => {
        if (!data.isFinal) {
          // Update or add interim caption from this peer
          const existingIdx = prev.findIndex(
            (c) => c.peerId === data.peerId && !c.isFinal,
          );

          if (existingIdx >= 0) {
            console.log(
              "[useSupabaseCaptions] Updating existing interim caption",
            );
            const updated = [...prev];
            updated[existingIdx] = newCaption;
            return updated;
          }

          console.log("[useSupabaseCaptions] Adding new interim caption");
          return [...prev, newCaption];
        }

        // Final caption - remove interim and add final
        console.log(
          "[useSupabaseCaptions] Adding final caption, removing interim if exists",
        );
        const filtered = prev.filter(
          (c) => !(c.peerId === data.peerId && !c.isFinal),
        );
        return [...filtered.slice(-(MAX_CAPTIONS - 1)), newCaption];
      });
    });

    channel.subscribe((status) => {
      console.log(
        "[useSupabaseCaptions] 📡 Subscription status:",
        status,
        "channel:",
        channelName,
      );
      if (status === "SUBSCRIBED") {
        console.log(
          "[useSupabaseCaptions] ✅ Successfully subscribed to channel",
        );
      }
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("[useSupabaseCaptions] ❌ Subscription error:", status);
      }
    });

    channelRef.current = channel;

    return () => {
      console.log(
        "[useSupabaseCaptions] 🔌 Unsubscribing from channel:",
        channelName,
      );
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [enabled, roomId, meetingId]);

  // Process mediasoup room captions (if any)
  useEffect(() => {
    if (!enabled || !roomCaptions || roomCaptions.length === 0) return;

    const incoming = roomCaptions.slice(-50);
    const additions = [];

    for (const raw of incoming) {
      const captionPeerId = raw?.peerId || "";
      const text = raw?.text?.trim();
      if (!captionPeerId || !text) continue;

      // Skip our own
      if (captionPeerId === peerIdRef.current) continue;

      const timestamp = raw?.timestamp || Date.now();
      const key = `${captionPeerId}|${timestamp}|${text}`;

      if (processedKeysRef.current.has(key)) continue;
      processedKeysRef.current.add(key);

      additions.push({
        id: `room-${captionPeerId}-${timestamp}-${Math.random().toString(36).slice(2)}`,
        peerId: captionPeerId,
        displayName:
          raw?.displayName ||
          raw?.speakerName ||
          (captionPeerId ? captionPeerId.slice(0, 8) : "Participant"),
        speakerName:
          raw?.displayName ||
          raw?.speakerName ||
          (captionPeerId ? captionPeerId.slice(0, 8) : "Participant"),
        sourceLang: raw?.language || raw?.lang || "en",
        language: raw?.language || raw?.lang || "en",
        text,
        isLocal: false,
        timestamp,
        isFinal: raw?.isFinal !== false,
      });
    }

    if (additions.length > 0) {
      setCaptions((prev) => [
        ...prev.slice(-(MAX_CAPTIONS - additions.length)),
        ...additions,
      ]);
    }
  }, [enabled, roomCaptions]);

  // Clear captions
  const clearCaptions = useCallback(() => {
    setCaptions([]);
    setInterimCaption("");
    processedKeysRef.current.clear();
  }, []);

  // Alias for backward compatibility
  const sendCaption = handleLocalCaption;

  return {
    captions,
    interimCaption,
    handleLocalCaption,
    sendCaption,
    clearCaptions,
  };
}
