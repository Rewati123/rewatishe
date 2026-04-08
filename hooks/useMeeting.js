/**
 * useMeeting Hook
 *
 * React hook for managing meeting state and interactions.
 * Uses the RoomClient class for all mediasoup WebRTC functionality.
 *
 * This is a clean implementation based on the working mediasoup-demo pattern.
 */

"use client";

import { useState, useRef, useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";
import RoomClient from "@/lib/mediasoup/RoomClient";

/**
 * @param {Object} opts
 * @param {string} opts.roomId - Meeting ID
 * @param {string} opts.peerId - Current user's profile ID
 * @param {Object} opts.profile - Current user's profile
 */
export default function useMeeting({ roomId, peerId, profile }) {
  // ---- Connection state ----
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [connectionState, setConnectionState] = useState("closed");

  // ---- Media state ----
  const [localAudioTrack, setLocalAudioTrack] = useState(null);
  const [localVideoTrack, setLocalVideoTrack] = useState(null);
  const [localScreenTrack, setLocalScreenTrack] = useState(null);
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoOff, setIsVideoOff] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // ---- Room state ----
  const [peers, setPeers] = useState([]);
  const [consumers, setConsumers] = useState(new Map());
  const [chatMessages, setChatMessages] = useState([]);
  const [handRaises, setHandRaises] = useState(new Set());
  const [speakingPeerIds, setSpeakingPeerIds] = useState(new Set());
  const [captions, setCaptions] = useState([]); // {peerId, text, isFinal, timestamp, displayName}

  // ---- Refs ----
  const roomClientRef = useRef(null);
  const consumersRef = useRef(new Map());
  const speakingPeerIdsRef = useRef(new Set()); // Use ref to track speaking without re-renders

  // ============================================================
  // SETUP ROOM CLIENT EVENT HANDLERS
  // ============================================================

  const setupRoomClientHandlers = useCallback(
    (client) => {
      // State changes
      client.on("stateChange", ({ state }) => {
        setConnectionState(state);
        if (state === "connected") {
          setIsConnected(true);
          setIsConnecting(false);
        } else if (state === "closed" || state === "disconnected") {
          setIsConnected(false);
        }
      });

      // Errors
      client.on("error", ({ error: errorMsg }) => {
        console.error("[useMeeting] Error:", errorMsg);
        setError(errorMsg);
      });

      // Joined room with existing peers
      client.on("joined", ({ peers: existingPeers }) => {
        console.log(
          "[useMeeting] Joined with peers:",
          existingPeers.length,
          existingPeers,
        );
        const mappedPeers = existingPeers.map((p) => {
          // Try multiple field names for display name
          const name = p.displayName || p.display_name || p.name || "";
          console.log("[useMeeting] Mapping peer:", p.id, "displayName:", name);
          return {
            peerId: p.id,
            profile: {
              id: p.id,
              full_name: name || `User ${p.id?.substring(0, 8) || "unknown"}`,
            },
            device: p.device,
          };
        });
        setPeers(mappedPeers);
      });

      // New peer joined
      client.on("newPeer", ({ peerId: newPeerId, displayName, device }) => {
        console.log(
          "[useMeeting] New peer:",
          newPeerId,
          "displayName:",
          displayName,
        );

        // Create a readable name fallback
        const friendlyName =
          displayName || `User ${newPeerId?.substring(0, 8) || "unknown"}`;

        setPeers((prev) => {
          const existingIndex = prev.findIndex((p) => p.peerId === newPeerId);

          if (existingIndex >= 0) {
            // Update existing peer (replace synthetic with real data)
            const existing = prev[existingIndex];
            if (existing._synthetic) {
              console.log(
                "[useMeeting] Replacing synthetic peer with real data:",
                newPeerId,
                friendlyName,
              );
              const updated = [...prev];
              updated[existingIndex] = {
                peerId: newPeerId,
                profile: {
                  id: newPeerId,
                  full_name:
                    displayName || existing.profile.full_name || friendlyName,
                },
                device,
              };
              return updated;
            }
            // Already have real peer data - update displayName if we got a better one
            if (displayName && existing.profile.full_name.startsWith("User ")) {
              const updated = [...prev];
              updated[existingIndex] = {
                ...existing,
                profile: {
                  ...existing.profile,
                  full_name: displayName,
                },
              };
              return updated;
            }
            return prev;
          }

          // New peer
          return [
            ...prev,
            {
              peerId: newPeerId,
              profile: {
                id: newPeerId,
                full_name: friendlyName,
              },
              device,
            },
          ];
        });
      });

      // Peer left
      client.on("peerClosed", ({ peerId: closedPeerId }) => {
        console.log("[useMeeting] Peer left:", closedPeerId);
        setPeers((prev) => prev.filter((p) => p.peerId !== closedPeerId));

        // Remove associated consumers
        setConsumers((prev) => {
          const next = new Map(prev);
          for (const [cid, entry] of next) {
            if (entry.peerId === closedPeerId) {
              next.delete(cid);
            }
          }
          consumersRef.current = next;
          return next;
        });
      });

      // Peer display name changed
      client.on(
        "peerDisplayNameChanged",
        ({ peerId: targetPeerId, displayName }) => {
          setPeers((prev) =>
            prev.map((p) => {
              if (p.peerId === targetPeerId) {
                return {
                  ...p,
                  profile: { ...p.profile, full_name: displayName },
                };
              }
              return p;
            }),
          );
        },
      );

      // New consumer (remote media)
      client.on(
        "newConsumer",
        ({
          consumer,
          consumerId,
          peerId: remotePeerId,
          kind,
          producerPaused,
          appData,
          track,
        }) => {
          console.log(
            "[useMeeting] New consumer:",
            kind,
            "from peer:",
            remotePeerId,
          );

          const stream = new MediaStream([track]);

          const entry = {
            consumer,
            consumerId,
            peerId: remotePeerId,
            kind,
            stream,
            track,
            paused: producerPaused || false,
            appData,
          };

          setConsumers((prev) => {
            const next = new Map(prev);
            next.set(consumerId, entry);
            consumersRef.current = next;
            return next;
          });

          // Ensure peer exists (in case consumer arrives before newPeer notification)
          setPeers((prev) => {
            if (!prev.some((p) => p.peerId === remotePeerId)) {
              // Create a friendly name from appData or truncated peerId
              const friendlyName =
                appData?.displayName ||
                `User ${remotePeerId?.substring(0, 8) || "unknown"}`;
              console.log(
                "[useMeeting] Creating synthetic peer for consumer:",
                remotePeerId,
                friendlyName,
              );
              return [
                ...prev,
                {
                  peerId: remotePeerId,
                  profile: {
                    id: remotePeerId,
                    full_name: friendlyName,
                  },
                  _synthetic: true,
                },
              ];
            }
            return prev;
          });
        },
      );

      // Consumer closed
      client.on("consumerClosed", ({ consumerId }) => {
        console.log("[useMeeting] Consumer closed:", consumerId);
        setConsumers((prev) => {
          const next = new Map(prev);
          next.delete(consumerId);
          consumersRef.current = next;
          return next;
        });
      });

      // Consumer paused
      client.on("consumerPaused", ({ consumerId }) => {
        setConsumers((prev) => {
          const next = new Map(prev);
          const entry = next.get(consumerId);
          if (entry) {
            next.set(consumerId, { ...entry, paused: true });
            consumersRef.current = next;
          }
          return next;
        });
      });

      // Consumer resumed
      client.on("consumerResumed", ({ consumerId }) => {
        setConsumers((prev) => {
          const next = new Map(prev);
          const entry = next.get(consumerId);
          if (entry) {
            next.set(consumerId, { ...entry, paused: false });
            consumersRef.current = next;
          }
          return next;
        });
      });

      client.on("chatMessage", (data) => {
        const incomingPeerId =
          data.peerId ?? data.userId ?? data.senderId ?? data.fromPeerId ?? "";

        const messageText = data.message ?? data.text ?? "";
        if (!messageText) {
          return;
        }

        const incomingProfile =
          data.profile ??
          data.senderProfile ??
          (incomingPeerId
            ? {
                id: incomingPeerId,
                full_name:
                  data.displayName ||
                  data.name ||
                  `User ${incomingPeerId.substring(0, 8)}`,
              }
            : null);

        const isLocal = incomingPeerId && incomingPeerId === peerId;

        setChatMessages((prev) => [
          ...prev,
          {
            peerId: incomingPeerId,
            profile: incomingProfile,
            message: messageText,
            isLocal,
            timestamp: new Date().toISOString(),
          },
        ]);

        if (!isLocal) {
          const senderName =
            incomingProfile?.full_name ||
            data.displayName ||
            data.name ||
            (incomingPeerId
              ? `User ${incomingPeerId.substring(0, 8)}`
              : "Participant");

          toast(`${senderName} says:`, {
            description: messageText,
            duration: 5000,
          });
        }
      });

      // Hand raises
      client.on("handRaise", ({ peerId: raisePeerId, raised }) => {
        setHandRaises((prev) => {
          const next = new Set(prev);
          if (raised) next.add(raisePeerId);
          else next.delete(raisePeerId);
          return next;
        });
      });

      // Captions from peers
      client.on("caption", (data) => {
        console.log(
          "[useMeeting] 📨 Caption event received:",
          {
            peerId: data.peerId?.substring(0, 8),
            text: data.text?.substring(0, 30),
            isFinal: data.isFinal,
            displayName: data.displayName,
          }
        );

        const captionPeerId = data.peerId || "";
        const captionText = data.text || "";
        const isFinal = data.isFinal || false;
        const displayName =
          data.displayName || `User ${captionPeerId?.substring(0, 8)}`;
        const timestamp = data.timestamp || Date.now();
        const language = data.language || "en";

        if (!captionText) {
          console.warn("[useMeeting] Empty caption text, skipping");
          return;
        }

        // Don't show our own captions (we see them locally)
        if (captionPeerId === peerId) {
          console.log("[useMeeting] Skipping own caption from mediasoup");
          return;
        }

        console.log("[useMeeting] ➕ Adding caption to state from peer:", captionPeerId.substring(0, 8));

        setCaptions((prev) => {
          // Always try to find and update existing interim caption from this peer
          const existingIdx = prev.findIndex(
            (c) => c.peerId === captionPeerId && !c.isFinal,
          );

          if (existingIdx >= 0) {
            console.log("[useMeeting] Updating existing interim caption");
            // Update existing interim caption
            const updated = [...prev];
            updated[existingIdx] = {
              ...updated[existingIdx],
              text: captionText,
              isFinal,
              timestamp,
            };

            // If final, remove old final captions from same peer
            if (isFinal) {
              return updated.filter(
                (c, idx) =>
                  idx === existingIdx || c.peerId !== captionPeerId || !c.isFinal,
              );
            }
            return updated;
          }

          console.log("[useMeeting] Creating new caption, total captions:", prev.length + 1);

          // No existing interim, create new caption
          const newCaption = {
            id: `${captionPeerId}-${timestamp}`,
            peerId: captionPeerId,
            text: captionText,
            isFinal,
            displayName,
            language,
            timestamp,
          };

          // Remove old captions from same peer if adding new one
          const filtered = prev.filter((c) => c.peerId !== captionPeerId);
          return [...filtered, newCaption].slice(-5);
        });
      });

      // Speaking peers (for UI indicators)
      // Use debounced updates to avoid excessive re-renders
      let speakingUpdateTimeout = null;
      client.on("speakingPeers", ({ peerIds, peerVolumes }) => {
        // Update ref immediately (no re-render)
        const speakingIds = new Set(
          peerVolumes
            ?.filter((pv) => pv.volume > -60)
            ?.map((pv) => pv.peerId) || [],
        );
        speakingPeerIdsRef.current = speakingIds;

        // Debounce state update to reduce re-renders
        if (speakingUpdateTimeout) clearTimeout(speakingUpdateTimeout);
        speakingUpdateTimeout = setTimeout(() => {
          setSpeakingPeerIds(new Set(speakingIds));
        }, 300); // Only update state every 300ms
      });

      // Mic events
      client.on("micEnabled", ({ track }) => {
        setLocalAudioTrack(track);
        setIsMuted(false);
      });

      client.on("micDisabled", () => {
        setLocalAudioTrack(null);
        setIsMuted(true);
      });

      client.on("micMuted", () => {
        setIsMuted(true);
      });

      client.on("micUnmuted", () => {
        setIsMuted(false);
      });

      // Webcam events
      client.on("webcamEnabled", ({ track }) => {
        setLocalVideoTrack(track);
        setIsVideoOff(false);
      });

      client.on("webcamDisabled", () => {
        if (localVideoTrack) {
          try {
            localVideoTrack.stop();
          } catch (_) {}
        }
        setLocalVideoTrack(null);
        setIsVideoOff(true);
      });

      // Screen share events
      client.on("screenShareEnabled", ({ track }) => {
        setLocalScreenTrack(track);
        setIsScreenSharing(true);
      });

      client.on("screenShareDisabled", () => {
        if (localScreenTrack) {
          try {
            localScreenTrack.stop();
          } catch (_) {}
        }
        setLocalScreenTrack(null);
        setIsScreenSharing(false);
      });

      // Disconnection
      client.on("disconnected", () => {
        console.warn("[useMeeting] Disconnected");
        setError("Disconnected from server");
      });
    },
    [localVideoTrack, localScreenTrack],
  );

  // ============================================================
  // CONNECT
  // ============================================================

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) {
      console.log("[useMeeting] Already connected or connecting");
      return;
    }

    if (!roomId || !peerId) {
      console.error("[useMeeting] Missing roomId or peerId");
      setError("Missing room or user information");
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      console.log("[useMeeting] Connecting to room:", roomId);

      // Initialize RoomClient with DataChannels enabled for captions
      const client = new RoomClient({
        roomId,
        peerId,
        displayName: profile?.full_name || "Guest",
        produce: true,
        consume: true,
        useDataChannel: true, // Enable for caption broadcasting
      });

      // Setup event handlers
      setupRoomClientHandlers(client);

      // Store ref
      roomClientRef.current = client;

      // Join room
      await client.join();

      // Enable caption DataProducer for broadcasting captions
      try {
        await client.enableCaptionDataProducer();
      } catch (err) {
        console.warn("[useMeeting] Caption DataProducer setup failed:", err.message);
        // Non-fatal - captions will fall back to notify
      }
    } catch (err) {
      console.error("[useMeeting] Connect error:", err);
      setError(`Failed to connect: ${err.message}`);
      setIsConnecting(false);

      if (roomClientRef.current) {
        roomClientRef.current.close();
        roomClientRef.current = null;
      }
    }
  }, [
    roomId,
    peerId,
    profile,
    isConnected,
    isConnecting,
    setupRoomClientHandlers,
  ]);

  // ============================================================
  // DISCONNECT
  // ============================================================

  const disconnect = useCallback(() => {
    console.log("[useMeeting] Disconnecting...");

    if (roomClientRef.current) {
      roomClientRef.current.close();
      roomClientRef.current = null;
    }

    // Clean up local tracks
    if (localAudioTrack) {
      try {
        localAudioTrack.stop();
      } catch (_) {}
    }
    if (localVideoTrack) {
      try {
        localVideoTrack.stop();
      } catch (_) {}
    }
    if (localScreenTrack) {
      try {
        localScreenTrack.stop();
      } catch (_) {}
    }

    // Reset state
    setIsConnected(false);
    setIsConnecting(false);
    setConnectionState("closed");
    setLocalAudioTrack(null);
    setLocalVideoTrack(null);
    setLocalScreenTrack(null);
    setIsMuted(true);
    setIsVideoOff(true);
    setIsScreenSharing(false);
    setPeers([]);
    setConsumers(new Map());
    consumersRef.current = new Map();
    setChatMessages([]);
    setHandRaises(new Set());
    setSpeakingPeerIds(new Set());
    setError(null);

    console.log("[useMeeting] Disconnected");
  }, [localAudioTrack, localVideoTrack, localScreenTrack]);

  // ============================================================
  // MEDIA CONTROLS
  // ============================================================

  const enableMic = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) {
      setError("Not connected");
      return;
    }

    try {
      await client.enableMic();
    } catch (err) {
      console.error("[useMeeting] enableMic error:", err);
      if (err.name === "NotAllowedError") {
        setError("Microphone permission denied");
      } else {
        setError(`Failed to enable microphone: ${err.message}`);
      }
    }
  }, []);

  const disableMic = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) return;

    try {
      await client.disableMic();
    } catch (err) {
      console.error("[useMeeting] disableMic error:", err);
    }
  }, []);

  const toggleMute = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) return;

    try {
      if (isMuted) {
        // If muted and we have a producer, unmute; otherwise enable mic
        const state = client.getState();
        if (state.hasMic) {
          await client.unmuteMic();
        } else {
          await client.enableMic();
        }
      } else {
        await client.muteMic();
      }
    } catch (err) {
      console.error("[useMeeting] toggleMute error:", err);
    }
  }, [isMuted]);

  const enableWebcam = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) {
      setError("Not connected");
      return;
    }

    try {
      await client.enableWebcam();
    } catch (err) {
      console.error("[useMeeting] enableWebcam error:", err);
      if (err.name === "NotAllowedError") {
        setError("Camera permission denied");
      } else {
        setError(`Failed to enable camera: ${err.message}`);
      }
    }
  }, []);

  const disableWebcam = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) return;

    try {
      await client.disableWebcam();
    } catch (err) {
      console.error("[useMeeting] disableWebcam error:", err);
    }
  }, []);

  const toggleVideo = useCallback(async () => {
    if (isVideoOff) {
      await enableWebcam();
    } else {
      await disableWebcam();
    }
  }, [isVideoOff, enableWebcam, disableWebcam]);

  const startScreenShare = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) {
      setError("Not connected");
      return;
    }

    try {
      await client.enableScreenShare();
    } catch (err) {
      console.error("[useMeeting] startScreenShare error:", err);
      // User cancellation is not an error
      if (err.name !== "NotAllowedError" && err.name !== "AbortError") {
        setError(`Failed to share screen: ${err.message}`);
      }
    }
  }, []);

  const stopScreenShare = useCallback(async () => {
    const client = roomClientRef.current;
    if (!client || client.closed) return;

    try {
      await client.disableScreenShare();
    } catch (err) {
      console.error("[useMeeting] stopScreenShare error:", err);
    }
  }, []);

  // ============================================================
  // START MEDIA (convenience function for initial join)
  // ============================================================

  const startMedia = useCallback(
    async (audioEnabled = true, videoEnabled = true) => {
      console.log("[useMeeting] startMedia:", { audioEnabled, videoEnabled });

      try {
        if (audioEnabled) {
          await enableMic();
        }

        // Small delay between mic and webcam to avoid overwhelming the transport
        if (audioEnabled && videoEnabled) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        if (videoEnabled) {
          await enableWebcam();
        }
      } catch (err) {
        console.error("[useMeeting] startMedia error:", err);
      }
    },
    [enableMic, enableWebcam],
  );

  // ============================================================
  // CHAT AND HAND RAISE
  // ============================================================

  const sendChatMessage = useCallback(
    (message) => {
      const client = roomClientRef.current;
      if (!client || client.closed) return;

      client.sendChatMessage(message);

      // Add to local messages immediately
      setChatMessages((prev) => [
        ...prev,
        {
          peerId,
          profile,
          message,
          timestamp: new Date().toISOString(),
          isLocal: true,
        },
      ]);
    },
    [peerId, profile],
  );

  const toggleHandRaise = useCallback(
    (raised) => {
      const client = roomClientRef.current;
      if (!client || client.closed) return;

      client.toggleHandRaise(raised);

      // Update local state immediately
      setHandRaises((prev) => {
        const next = new Set(prev);
        if (raised) next.add(peerId);
        else next.delete(peerId);
        return next;
      });
    },
    [peerId],
  );

  // ============================================================
  // CAPTIONS
  // ============================================================

  const sendCaption = useCallback(
    (text, isFinal = false, language = "en") => {
      const client = roomClientRef.current;
      if (!client || client.closed) return;

      client.sendCaption(text, isFinal, language);

      // Also add to local captions so we see our own speech
      const timestamp = Date.now();
      setCaptions((prev) => {
        // Always try to find and update existing interim caption from this peer
        const existingIdx = prev.findIndex(
          (c) => c.peerId === peerId && !c.isFinal,
        );

        if (existingIdx >= 0) {
          // Update existing interim caption
          const updated = [...prev];
          updated[existingIdx] = {
            ...updated[existingIdx],
            text,
            isFinal,
            timestamp,
          };

          // If final, remove old final captions from same peer to prevent stacking
          if (isFinal) {
            return updated.filter(
              (c, idx) =>
                idx === existingIdx || c.peerId !== peerId || !c.isFinal,
            );
          }
          return updated;
        }

        // No existing interim, create new caption
        const newCaption = {
          id: `${peerId}-${timestamp}`,
          peerId,
          text,
          isFinal,
          displayName: profile?.full_name || "You",
          language,
          timestamp,
          isLocal: true,
        };

        // Remove old captions from same peer if adding new one
        const filtered = prev.filter((c) => c.peerId !== peerId);
        return [...filtered, newCaption].slice(-5);
      });
    },
    [peerId, profile],
  );

  const clearCaptions = useCallback(() => {
    setCaptions([]);
  }, []);

  // ============================================================
  // BUILD LOCAL STREAM FOR VIDEO COMPONENTS
  // ============================================================

  // Use useMemo to prevent creating new MediaStream on every render
  // This prevents video blinking when speakingPeers notifications come in
  const localStream = useMemo(() => {
    const tracks = [];
    if (localAudioTrack) tracks.push(localAudioTrack);
    if (localVideoTrack) tracks.push(localVideoTrack);
    if (tracks.length === 0) return null;
    return new MediaStream(tracks);
  }, [localAudioTrack, localVideoTrack]);

  // ============================================================
  // RETURN HOOK API
  // ============================================================

  return {
    // State
    isConnected,
    isConnecting,
    error,
    connectionState,
    localStream,
    localAudioTrack,
    localVideoTrack,
    localScreenTrack,
    isMuted,
    isVideoOff,
    isScreenSharing,
    peers,
    consumers,
    chatMessages,
    handRaises,
    speakingPeerIds,
    captions,

    // Actions
    connect,
    disconnect,
    startMedia,
    enableMic,
    disableMic,
    toggleMute,
    enableWebcam,
    disableWebcam,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    sendChatMessage,
    toggleHandRaise,
    sendCaption,
    clearCaptions,
  };
}
