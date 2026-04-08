/**
 * useMeeting Hook
 *
 * Manages the entire meeting lifecycle:
 *  - Protoo WebSocket connection to external MediaSoup server
 *  - mediasoup-client Device setup
 *  - Transports, producers, consumers
 *  - Peer list, chat, hand-raise state
 *
 * Follows mediasoup-demo v3 patterns for proper produce/consume flow.
 *
 * FIXES (Feb 2026):
 *  - Handle both `id` and `consumerId` from server (different implementations)
 *  - Add `streamId` parameter for proper stream synchronization
 *  - Fix accept/resume flow: accept() before server resumes consumer
 *  - Add transport closed checks before producing
 *  - Add comprehensive consumer event handlers
 *  - Add connection state monitoring
 *  - Improve error messages and handling
 */

"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import * as mediasoupClient from "mediasoup-client";
import { createProtooConnection } from "@/lib/mediasoup-client";

/**
 * @param {object} opts
 * @param {string} opts.roomId   - Meeting ID
 * @param {string} opts.peerId   - Current user's profile ID
 * @param {string} opts.token    - Supabase access token
 * @param {object} opts.profile  - Current user's profile
 */
export default function useMeeting({ roomId, peerId, token, profile }) {
  // ---- Connection state ----
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  // ---- Media state ----
  const [localStream, setLocalStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // ---- Room state ----
  const [peers, setPeers] = useState([]);
  const [consumers, setConsumers] = useState(new Map());
  const [chatMessages, setChatMessages] = useState([]);
  const [handRaises, setHandRaises] = useState(new Set());

  // ---- Refs (not triggering re-renders) ----
  const peerRef = useRef(null);
  const deviceRef = useRef(null);
  const sendTransportRef = useRef(null);
  const recvTransportRef = useRef(null);
  const audioProducerRef = useRef(null);
  const videoProducerRef = useRef(null);
  const screenProducerRef = useRef(null);
  const consumersRef = useRef(new Map());

  // ============================================================
  // CONNECT – Establish signaling + transports
  // ============================================================

  const connect = useCallback(async () => {
    if (isConnected || isConnecting) return;
    setIsConnecting(true);
    setError(null);

    try {
      // 1. Connect protoo peer
      console.log("[useMeeting] Step 1: Connecting to protoo server...");
      const peer = await createProtooConnection({ roomId, peerId, token });
      peerRef.current = peer;
      console.log("[useMeeting] Step 1: ✓ Connected");

      // 2. Get router RTP capabilities
      console.log("[useMeeting] Step 2: Requesting router RTP capabilities...");
      const { routerRtpCapabilities } = await peer.request(
        "getRouterRtpCapabilities",
      );
      console.log(
        "[useMeeting] Step 2: ✓ Got RTP capabilities:",
        routerRtpCapabilities,
      );
      console.log(
        "[useMeeting] Step 2: Codecs count:",
        routerRtpCapabilities?.codecs?.length,
      );

      // 3. Load mediasoup-client Device
      console.log("[useMeeting] Step 3: Loading device...");
      console.log(
        "[useMeeting] mediasoup-client version:",
        mediasoupClient.version,
      );
      const device = new mediasoupClient.Device();
      await device.load({ routerRtpCapabilities });
      deviceRef.current = device;
      console.log("[useMeeting] Step 3: ✓ Device loaded");
      console.log("[useMeeting] Device handler:", device.handlerName);
      console.log(
        "[useMeeting] Device can produce audio:",
        device.canProduce("audio"),
      );
      console.log(
        "[useMeeting] Device can produce video:",
        device.canProduce("video"),
      );

      // 4. Create send transport
      console.log("[useMeeting] Step 4: Creating send transport...");
      const sendTransportInfo = await peer.request("createWebRtcTransport", {
        forceTcp: false,
        producing: true,
        consuming: false,
        sctpCapabilities: device.sctpCapabilities,
        appData: { direction: "producer" },
      });

      const sendTransport = device.createSendTransport({
        id: sendTransportInfo.id || sendTransportInfo.transportId,
        iceParameters: sendTransportInfo.iceParameters,
        iceCandidates: sendTransportInfo.iceCandidates,
        dtlsParameters: sendTransportInfo.dtlsParameters,
        sctpParameters: sendTransportInfo.sctpParameters,
      });

      sendTransport.on(
        "connect",
        async ({ dtlsParameters }, callback, errback) => {
          try {
            console.log("[useMeeting] Send transport connecting...");
            await peer.request("connectWebRtcTransport", {
              transportId: sendTransport.id,
              dtlsParameters,
            });
            console.log("[useMeeting] Send transport connected");
            callback();
          } catch (err) {
            console.error("[useMeeting] Send transport connect error:", err);
            errback(err);
          }
        },
      );

      sendTransport.on(
        "produce",
        async ({ kind, rtpParameters, appData }, callback, errback) => {
          try {
            console.log("[useMeeting] Producing", kind, "...");
            const { producerId } = await peer.request("produce", {
              transportId: sendTransport.id,
              kind,
              rtpParameters,
              appData,
            });
            console.log("[useMeeting] Produced", kind, "with id:", producerId);
            callback({ id: producerId });
          } catch (err) {
            console.error("[useMeeting] Produce error:", err);
            errback(err);
          }
        },
      );

      sendTransport.on("connectionstatechange", (state) => {
        console.log("[useMeeting] Send transport state:", state);
        if (state === "failed" || state === "closed") {
          console.error("[useMeeting] Send transport failed/closed");
          setError("Connection failed. Please try again.");
        }
      });

      sendTransportRef.current = sendTransport;
      console.log("[useMeeting] Step 4: ✓ Send transport created");

      // 5. Create recv transport
      console.log("[useMeeting] Step 5: Creating recv transport...");
      const recvTransportInfo = await peer.request("createWebRtcTransport", {
        forceTcp: false,
        producing: false,
        consuming: true,
        sctpCapabilities: device.sctpCapabilities,
        appData: { direction: "consumer" },
      });

      const recvTransport = device.createRecvTransport({
        id: recvTransportInfo.id || recvTransportInfo.transportId,
        iceParameters: recvTransportInfo.iceParameters,
        iceCandidates: recvTransportInfo.iceCandidates,
        dtlsParameters: recvTransportInfo.dtlsParameters,
        sctpParameters: recvTransportInfo.sctpParameters,
      });

      recvTransport.on(
        "connect",
        async ({ dtlsParameters }, callback, errback) => {
          try {
            console.log("[useMeeting] Recv transport connecting...");
            await peer.request("connectWebRtcTransport", {
              transportId: recvTransport.id,
              dtlsParameters,
            });
            console.log("[useMeeting] Recv transport connected");
            callback();
          } catch (err) {
            console.error("[useMeeting] Recv transport connect error:", err);
            errback(err);
          }
        },
      );

      recvTransport.on("connectionstatechange", (state) => {
        console.log("[useMeeting] Recv transport state:", state);
        if (state === "failed" || state === "closed") {
          console.error("[useMeeting] Recv transport failed/closed");
        }
      });

      recvTransportRef.current = recvTransport;
      console.log("[useMeeting] Step 5: ✓ Recv transport created");

      // 6. Register protoo notification handlers
      setupProtooHandlers(peer);

      // 7. Join the room – get existing peers
      const joinResponse = await peer.request("join", {
        displayName: profile?.full_name || "Guest",
        device: { name: "SHEconomy Web" },
        rtpCapabilities: device.rtpCapabilities,
      });

      console.log(
        "[useMeeting] RAW join response:",
        JSON.stringify(joinResponse, null, 2),
      );

      const existingPeers = joinResponse.peers || [];
      console.log(
        "[useMeeting] Join response peers count:",
        existingPeers.length,
      );
      console.log("[useMeeting] First peer (if any):", existingPeers[0]);

      // Map peers - server may use different property names
      const mappedPeers = existingPeers
        .map((p, index) => {
          console.log(`[useMeeting] Raw peer ${index} structure:`, {
            keys: Object.keys(p),
            hasId: !!p.id,
            hasPeerId: !!p.peerId,
            hasDisplayName: !!p.displayName,
            fullObject: p,
          });

          // Try different possible peer ID properties
          const peerId = p.id || p.peerId || p.userId || p.user_id;
          const displayName =
            p.displayName ||
            p.display_name ||
            p.name ||
            p.full_name ||
            p.device?.name;

          console.log(`[useMeeting] Mapping peer ${index}:`, {
            rawKeys: Object.keys(p),
            extractedPeerId: peerId,
            extractedDisplayName: displayName,
          });

          if (!peerId) {
            console.warn(
              `[useMeeting] Peer ${index} has no valid ID, will be filtered out`,
            );
          }

          return {
            peerId: peerId,
            profile: {
              id: peerId,
              full_name: displayName || "Participant",
              ...p.profile,
            },
            _rawData: p, // Keep raw data for debugging
          };
        })
        .filter((p) => {
          const isValid = !!p.peerId;
          if (!isValid) {
            console.warn("[useMeeting] Filtering out peer with no peerId:", p);
          }
          return isValid;
        }); // Filter out peers with no valid ID

      console.log(
        "[useMeeting] Final mapped peers:",
        mappedPeers.length,
        mappedPeers,
      );
      setPeers(mappedPeers);

      setIsConnected(true);
      console.log("[useMeeting] ✓ Connected to MediaSoup server");
    } catch (err) {
      console.error("[useMeeting] Connection error:", err);
      setError(err.message);
    } finally {
      setIsConnecting(false);
    }
  }, [roomId, peerId, token, profile?.full_name]);

  // ============================================================
  // PROTOO EVENT HANDLERS
  // ============================================================

  function setupProtooHandlers(peer) {
    peer.on("request", async (request, accept, reject) => {
      switch (request.method) {
        case "newConsumer": {
          try {
            console.log(
              "[useMeeting] newConsumer request:",
              JSON.stringify(request.data, null, 2),
            );
            const {
              peerId: producerPeerId,
              producerId,
              id,
              consumerId, // Server may send consumerId instead of id
              kind,
              rtpParameters,
              type,
              appData = {},
              producerPaused,
            } = request.data;

            const recvTransport = recvTransportRef.current;
            if (!recvTransport) {
              reject(new Error("No recv transport"));
              return;
            }

            // Use consumerId if id is not provided (different server implementations)
            const consumerIdToUse = consumerId || id;

            if (!consumerIdToUse) {
              reject(new Error("Missing consumer id"));
              return;
            }

            // Extract displayName from appData or use fallback
            const displayName =
              appData.displayName || request.data.displayName || "Participant";

            console.log(
              "[useMeeting] Creating consumer with displayName:",
              displayName,
              "from peer:",
              producerPeerId,
            );

            const consumer = await recvTransport.consume({
              id: consumerIdToUse,
              producerId,
              kind,
              rtpParameters,
              // streamId helps with stream synchronization
              streamId: `${producerPeerId}-${
                appData.source === "screen" ? "screen" : "audio-video"
              }`,
              appData: {
                ...appData,
                peerId: producerPeerId,
                displayName: displayName, // Store for synthetic peer creation
              },
            });

            if (producerPaused) consumer.pause();

            const stream = new MediaStream([consumer.track]);

            const entry = {
              consumer,
              peerId: producerPeerId,
              producerId,
              kind,
              stream,
              appData,
              paused: producerPaused || false, // Track producer paused state
            };

            // Handle consumer events
            consumer.on("transportclose", () => {
              console.log("[useMeeting] Consumer transport closed");
              setConsumers((prev) => {
                const next = new Map(prev);
                next.delete(consumer.id);
                consumersRef.current = next;
                return next;
              });
            });

            consumer.on("producerclose", () => {
              console.log("[useMeeting] Consumer producer closed");
              setConsumers((prev) => {
                const next = new Map(prev);
                next.delete(consumer.id);
                consumersRef.current = next;
                return next;
              });
            });

            consumer.on("producerpause", () => {
              console.log(
                `[useMeeting] Consumer ${kind} producer paused for peer:`,
                producerPeerId,
              );
              setConsumers((prev) => {
                const next = new Map(prev);
                const entry = next.get(consumer.id);
                if (entry) {
                  next.set(consumer.id, { ...entry, paused: true });
                  consumersRef.current = next;
                  console.log(
                    "[useMeeting] Updated consumer paused state to true",
                  );
                }
                return next;
              });
            });

            consumer.on("producerresume", () => {
              console.log(
                `[useMeeting] Consumer ${kind} producer resumed for peer:`,
                producerPeerId,
              );
              setConsumers((prev) => {
                const next = new Map(prev);
                const entry = next.get(consumer.id);
                if (entry) {
                  next.set(consumer.id, { ...entry, paused: false });
                  consumersRef.current = next;
                  console.log(
                    "[useMeeting] Updated consumer paused state to false",
                  );
                }
                return next;
              });
            });

            consumer.on("trackended", () => {
              console.log("[useMeeting] Consumer track ended");
            });

            setConsumers((prev) => {
              const next = new Map(prev);
              next.set(consumer.id, entry);
              consumersRef.current = next;
              return next;
            });

            // IMPORTANT: Accept BEFORE resuming
            // This signals to the server that we're ready
            accept();

            // Note: Server will resume the consumer after accept()
            // We don't need to call resumeConsumer here
            console.log(
              "[useMeeting] ✓ Consumer created:",
              kind,
              "from peer:",
              producerPeerId,
              "| Consumer ID:",
              consumer.id,
              "| Stream ID:",
              stream.id,
            );
          } catch (err) {
            console.error("[useMeeting] newConsumer error:", err);
            reject(err);
          }
          break;
        }

        default:
          console.warn("[useMeeting] Unknown request method:", request.method);
          reject(new Error(`Unknown request: ${request.method}`));
      }
    });

    peer.on("notification", (notification) => {
      switch (notification.method) {
        case "producerScore":
        case "consumerScore":
          break;

        case "newPeer": {
          const rawData = notification.data;
          console.log(
            "[useMeeting] RAW newPeer notification:",
            JSON.stringify(rawData, null, 2),
          );

          const { id, displayName, ...rest } = rawData;

          // Try multiple possible peer ID properties
          const peerId =
            id || rawData.peerId || rawData.userId || rawData.user_id;
          const peerDisplayName =
            displayName ||
            rawData.display_name ||
            rawData.name ||
            rawData.full_name;

          console.log("[useMeeting] newPeer extracted values:", {
            id,
            peerId,
            displayName,
            peerDisplayName,
            restData: rest,
          });

          if (!peerId) {
            console.error(
              "[useMeeting] newPeer has no valid peer ID, skipping!",
            );
            break;
          }

          setPeers((prev) => {
            // Check if peer exists (including synthetic peers from consumers)
            const existingIndex = prev.findIndex((p) => p.peerId === peerId);

            if (existingIndex >= 0) {
              // Update existing peer (replace synthetic with real data)
              const existing = prev[existingIndex];
              if (existing._synthetic) {
                console.log(
                  "[useMeeting] Replacing synthetic peer with real data:",
                  peerId,
                );
                const updated = [...prev];
                updated[existingIndex] = {
                  peerId: peerId,
                  profile: {
                    id: peerId,
                    full_name: peerDisplayName || existing.profile.full_name,
                    ...rest.profile,
                  },
                };
                return updated;
              } else {
                console.log("[useMeeting] Peer already exists:", peerId);
                return prev;
              }
            }

            const newPeer = {
              peerId: peerId,
              profile: {
                id: peerId,
                full_name: peerDisplayName || "Participant",
                ...rest.profile,
              },
            };
            console.log("[useMeeting] Adding new peer:", newPeer);
            return [...prev, newPeer];
          });
          break;
        }

        case "peerClosed": {
          const { peerId: closedPeerId } = notification.data;
          setPeers((prev) => prev.filter((p) => p.peerId !== closedPeerId));

          setConsumers((prev) => {
            const next = new Map(prev);
            for (const [cid, c] of next) {
              if (c.peerId === closedPeerId) {
                try {
                  c.consumer.close();
                } catch (_) {}
                next.delete(cid);
              }
            }
            consumersRef.current = next;
            return next;
          });
          break;
        }

        case "consumerClosed": {
          const { consumerId } = notification.data;
          setConsumers((prev) => {
            const next = new Map(prev);
            const entry = next.get(consumerId);
            if (entry) {
              try {
                entry.consumer.close();
              } catch (_) {}
              next.delete(consumerId);
            }
            consumersRef.current = next;
            return next;
          });
          break;
        }

        case "consumerPaused": {
          const { consumerId } = notification.data;
          console.log(
            "[useMeeting] consumerPaused notification for:",
            consumerId,
          );

          setConsumers((prev) => {
            const next = new Map(prev);
            const entry = next.get(consumerId);
            if (entry) {
              entry.consumer.pause();
              // CRITICAL: Update entry paused state so UI reflects pause
              next.set(consumerId, { ...entry, paused: true });
              consumersRef.current = next;
              console.log(
                "[useMeeting] Consumer paused and state updated:",
                consumerId,
              );
            }
            return next;
          });
          break;
        }

        case "consumerResumed": {
          const { consumerId } = notification.data;
          console.log(
            "[useMeeting] consumerResumed notification for:",
            consumerId,
          );

          setConsumers((prev) => {
            const next = new Map(prev);
            const entry = next.get(consumerId);
            if (entry) {
              entry.consumer.resume();
              // CRITICAL: Update entry paused state so UI reflects resume
              next.set(consumerId, { ...entry, paused: false });
              consumersRef.current = next;
              console.log(
                "[useMeeting] Consumer resumed and state updated:",
                consumerId,
              );
            }
            return next;
          });
          break;
        }

        case "chatMessage": {
          setChatMessages((prev) => [...prev, notification.data]);
          break;
        }

        case "handRaise": {
          const data = notification.data;
          setHandRaises((prev) => {
            const next = new Set(prev);
            if (data.raised) next.add(data.peerId);
            else next.delete(data.peerId);
            return next;
          });
          break;
        }

        case "screenShare":
        case "activeSpeaker":
        case "downlinkBwe":
          break;

        default:
          console.log("[useMeeting] Notification:", notification.method);
      }
    });

    peer.on("disconnected", () => {
      setIsConnected(false);
      console.warn("[useMeeting] Disconnected from MediaSoup server");
      console.trace("[useMeeting] Disconnect trace");
      setError("Disconnected from server. Attempting to reconnect...");
    });

    peer.on("close", () => {
      setIsConnected(false);
      console.warn("[useMeeting] Peer connection closed");
      console.trace("[useMeeting] Close trace");
      // Mark transports as invalid
      if (sendTransportRef.current) {
        console.log("[useMeeting] Marking send transport as invalid");
      }
      if (recvTransportRef.current) {
        console.log("[useMeeting] Marking recv transport as invalid");
      }
    });
  }

  // ============================================================
  // PRODUCE – Enable microphone (following mediasoup-demo pattern)
  // ============================================================

  const enableMic = useCallback(async () => {
    const device = deviceRef.current;
    const sendTransport = sendTransportRef.current;
    const peer = peerRef.current;

    if (!device || !sendTransport || !peer) {
      console.warn(
        "[useMeeting] enableMic: not ready (no device/transport/peer)",
      );
      return;
    }

    // Check if peer connection is closed
    if (peer.closed) {
      console.error("[useMeeting] enableMic: peer connection is closed");
      setError("Connection closed. Please reconnect.");
      return;
    }

    // Check if transport is closed
    if (sendTransport.closed) {
      console.error("[useMeeting] enableMic: sendTransport is closed");
      setError("Transport closed. Please reconnect.");
      return;
    }

    // Guard: check if the device can produce audio
    if (!device.canProduce("audio")) {
      console.warn(
        "[useMeeting] enableMic: device cannot produce audio (router does not support audio codecs)",
      );
      return;
    }

    // Already producing audio
    if (audioProducerRef.current) {
      console.warn("[useMeeting] enableMic: already producing audio");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) {
        console.warn("[useMeeting] enableMic: no audio track obtained");
        return;
      }

      const producer = await sendTransport.produce({
        track: audioTrack,
        codecOptions: {
          opusStereo: false,
          opusDtx: true,
          opusFec: true,
          opusNack: true,
        },
        appData: {
          source: "mic",
          displayName: profile?.full_name || "Guest", // Pass name for server to broadcast
        },
      });

      audioProducerRef.current = producer;
      setIsMuted(false);

      console.log(
        "[useMeeting] ✓ Audio producer created with ID:",
        producer.id,
      );

      // Update local stream
      setLocalStream((prev) => {
        const newStream = prev
          ? new MediaStream(prev.getTracks())
          : new MediaStream();
        newStream.addTrack(audioTrack);
        return newStream;
      });

      producer.on("transportclose", () => {
        console.log("[useMeeting] Audio producer transport closed");
        audioProducerRef.current = null;
      });

      producer.on("trackended", () => {
        console.log("[useMeeting] Mic track ended");
        disableMic();
      });

      console.log("[useMeeting] ✓ Mic enabled with producer ID:", producer.id);
      console.log(
        "[useMeeting] Audio producer state - paused:",
        producer.paused,
        "closed:",
        producer.closed,
      );
    } catch (err) {
      console.error("[useMeeting] enableMic error:", err);
      if (err.name === "NotAllowedError") {
        setError(
          "Microphone permission denied. Please allow microphone access.",
        );
      } else if (err.message?.includes("closed")) {
        setError(
          "Transport closed. Please disconnect and reconnect to the meeting.",
        );
      } else {
        setError(`Failed to enable microphone: ${err.message}`);
      }
    }
  }, []);

  // ============================================================
  // Disable microphone
  // ============================================================

  const disableMic = useCallback(() => {
    const producer = audioProducerRef.current;
    const peer = peerRef.current;

    if (!producer) return;

    producer.close();

    // Notify server
    if (peer && !peer.closed) {
      peer
        .request("closeProducer", { producerId: producer.id })
        .catch((err) =>
          console.warn("[useMeeting] closeProducer (mic) error:", err.message),
        );
    }

    audioProducerRef.current = null;
    setIsMuted(true);
    console.log("[useMeeting] ✓ Mic disabled");
  }, []);

  // ============================================================
  // PRODUCE – Enable webcam (following mediasoup-demo pattern)
  // ============================================================

  const enableWebcam = useCallback(async () => {
    const device = deviceRef.current;
    const sendTransport = sendTransportRef.current;
    const peer = peerRef.current;

    if (!device || !sendTransport || !peer) {
      console.warn("[useMeeting] enableWebcam: not ready");
      return;
    }

    // Check if peer connection is closed
    if (peer.closed) {
      console.error("[useMeeting] enableWebcam: peer connection is closed");
      setError("Connection closed. Please reconnect.");
      return;
    }

    // Check if transport is closed
    if (sendTransport.closed) {
      console.error("[useMeeting] enableWebcam: sendTransport is closed");
      setError("Transport closed. Please reconnect.");
      return;
    }

    if (!device.canProduce("video")) {
      console.warn("[useMeeting] enableWebcam: device cannot produce video");
      return;
    }

    if (videoProducerRef.current) {
      console.warn("[useMeeting] enableWebcam: already producing video");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 },
        },
      });

      const videoTrack = stream.getVideoTracks()[0];
      if (!videoTrack) {
        console.warn("[useMeeting] enableWebcam: no video track obtained");
        return;
      }

      const producer = await sendTransport.produce({
        track: videoTrack,
        codecOptions: {
          videoGoogleStartBitrate: 1000,
        },
        appData: {
          source: "webcam",
          displayName: profile?.full_name || "Guest", // Pass name for server to broadcast
        },
      });

      videoProducerRef.current = producer;
      setIsVideoOff(false);

      console.log(
        "[useMeeting] ✓ Video producer created with ID:",
        producer.id,
      );

      // Update local stream
      setLocalStream((prev) => {
        const newStream = prev
          ? new MediaStream(prev.getTracks())
          : new MediaStream();
        newStream.addTrack(videoTrack);
        return newStream;
      });

      producer.on("transportclose", () => {
        console.log("[useMeeting] Video producer transport closed");
        videoProducerRef.current = null;
      });

      producer.on("trackended", () => {
        console.log("[useMeeting] Webcam track ended");
        disableWebcam();
      });

      console.log(
        "[useMeeting] ✓ Webcam enabled with producer ID:",
        producer.id,
      );
      console.log(
        "[useMeeting] Video producer state - paused:",
        producer.paused,
        "closed:",
        producer.closed,
      );
    } catch (err) {
      console.error("[useMeeting] enableWebcam error:", err);
      if (err.name === "NotAllowedError") {
        setError("Camera permission denied. Please allow camera access.");
      } else if (err.message?.includes("closed")) {
        setError(
          "Transport closed. Please disconnect and reconnect to the meeting.",
        );
      } else {
        setError(`Failed to enable camera: ${err.message}`);
      }
    }
  }, []);

  // ============================================================
  // Disable webcam
  // ============================================================

  const disableWebcam = useCallback(() => {
    const producer = videoProducerRef.current;
    const peer = peerRef.current;

    if (!producer) return;

    // Stop the track to turn off camera light
    try {
      producer.track?.stop();
    } catch (_) {}

    producer.close();

    // Notify server
    if (peer && !peer.closed) {
      peer
        .request("closeProducer", { producerId: producer.id })
        .catch((err) =>
          console.warn(
            "[useMeeting] closeProducer (webcam) error:",
            err.message,
          ),
        );
    }

    videoProducerRef.current = null;
    setIsVideoOff(true);

    // Remove video track from local stream
    setLocalStream((prev) => {
      if (!prev) return null;
      const audioTracks = prev.getAudioTracks();
      if (audioTracks.length > 0) {
        return new MediaStream(audioTracks);
      }
      return null;
    });

    console.log("[useMeeting] ✓ Webcam disabled");
  }, []);

  // ============================================================
  // Start all media (convenience function for initial join)
  // ============================================================

  const startMedia = useCallback(
    async (audioEnabled = true, videoEnabled = true) => {
      try {
        if (audioEnabled) {
          console.log("[useMeeting] startMedia: Enabling microphone...");
          await enableMic();
          console.log("[useMeeting] startMedia: Microphone enabled");
        } else {
          // User explicitly doesn't want audio
          setIsMuted(true);
        }

        // Small delay to ensure mic production completes
        if (audioEnabled && videoEnabled) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }

        // Check if connection is still valid
        const peer = peerRef.current;
        if (!peer || peer.closed) {
          console.error(
            "[useMeeting] startMedia: Peer connection closed after enabling mic",
          );
          setError("Connection lost. Please try reconnecting.");
          return;
        }

        // Check if transport is still valid before enabling video
        const sendTransport = sendTransportRef.current;
        if (videoEnabled && sendTransport && !sendTransport.closed) {
          console.log("[useMeeting] startMedia: Enabling webcam...");
          await enableWebcam();
          console.log("[useMeeting] startMedia: Webcam enabled");
        } else if (videoEnabled && (!sendTransport || sendTransport.closed)) {
          console.warn(
            "[useMeeting] startMedia: Cannot enable webcam, transport is closed",
          );
          setError(
            "Connection lost after enabling microphone. Please try reconnecting.",
          );
        } else {
          // User explicitly doesn't want video
          setIsVideoOff(true);
        }

        console.log("[useMeeting] startMedia: Initial setup complete");
      } catch (err) {
        console.error("[useMeeting] startMedia error:", err);
        setError(`Failed to start media: ${err.message}`);
      }
    },
    [enableMic, enableWebcam],
  );

  // ============================================================
  // CONTROLS – Toggle mic (mute/unmute via pause/resume)
  // ============================================================

  const toggleMute = useCallback(() => {
    const producer = audioProducerRef.current;
    const peer = peerRef.current;

    if (!producer) {
      // No producer exists – try to enable mic
      console.log("[useMeeting] No audio producer, enabling mic...");
      enableMic();
      return;
    }

    try {
      if (producer.paused) {
        // Resume - local only, server auto-detects via RTP
        console.log("[useMeeting] Resuming mic producer (local only)...");
        producer.resume();
        setIsMuted(false);
        console.log("[useMeeting] ✓ Mic resumed (unmuted)");
      } else {
        // Pause - local only, server auto-detects when RTP stops
        console.log("[useMeeting] Pausing mic producer (local only)...");
        producer.pause();
        setIsMuted(true);
        console.log("[useMeeting] ✓ Mic paused (muted)");
      }
    } catch (err) {
      console.error("[useMeeting] toggleMute error:", err);
    }
  }, [enableMic]);

  // ============================================================
  // CONTROLS – Toggle video (enable/disable webcam)
  // ============================================================

  const toggleVideo = useCallback(() => {
    const producer = videoProducerRef.current;

    if (!producer) {
      // No producer – enable webcam
      console.log("[useMeeting] No video producer, enabling webcam...");
      enableWebcam();
      return;
    }

    // For video, completely disable/enable to turn camera light off/on
    // This provides better UX than pause/resume which keeps camera on
    if (producer.closed || isVideoOff) {
      // Enable new webcam
      console.log("[useMeeting] Video is off, enabling webcam...");
      enableWebcam();
    } else {
      // Disable current webcam
      console.log("[useMeeting] Video is on, disabling webcam...");
      disableWebcam();
    }
  }, [enableWebcam, disableWebcam, isVideoOff]);

  // ============================================================
  // Screen sharing
  // ============================================================

  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" },
        audio: false,
      });

      const screenTrack = screenStream.getVideoTracks()[0];
      const sendTransport = sendTransportRef.current;

      if (sendTransport && screenTrack) {
        const producer = await sendTransport.produce({
          track: screenTrack,
          appData: { source: "screen" },
        });
        screenProducerRef.current = producer;
        setIsScreenSharing(true);

        const peer = peerRef.current;
        if (peer && !peer.closed) {
          peer.notify("screenShare", { active: true }).catch(() => {});
        }

        screenTrack.onended = () => {
          stopScreenShare();
        };
      }
    } catch (err) {
      console.error("[useMeeting] Screen share error:", err);
    }
  }, []);

  const stopScreenShare = useCallback(() => {
    const producer = screenProducerRef.current;
    if (producer) {
      try {
        producer.track?.stop();
      } catch (_) {}
      producer.close();

      const peer = peerRef.current;
      if (peer && !peer.closed) {
        peer
          .request("closeProducer", { producerId: producer.id })
          .catch(() => {});
      }
      screenProducerRef.current = null;
    }
    setIsScreenSharing(false);

    const peer = peerRef.current;
    if (peer && !peer.closed) {
      peer.notify("screenShare", { active: false }).catch(() => {});
    }
  }, []);

  // ============================================================
  // Hand raise & Chat
  // ============================================================

  const toggleHandRaise = useCallback(
    (raised) => {
      const peer = peerRef.current;
      if (peer && !peer.closed) {
        peer.notify("handRaise", { raised }).catch(() => {});
      }
      setHandRaises((prev) => {
        const next = new Set(prev);
        if (raised) next.add(peerId);
        else next.delete(peerId);
        return next;
      });
    },
    [peerId],
  );

  const sendChatMessage = useCallback(
    (message) => {
      const peer = peerRef.current;
      if (peer && !peer.closed) {
        peer.notify("chatMessage", { message }).catch(() => {});
      }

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

  // ============================================================
  // DISCONNECT
  // ============================================================

  const disconnect = useCallback(() => {
    // Stop all local tracks
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      setLocalStream(null);
    }

    // Close producers
    if (audioProducerRef.current) {
      try {
        audioProducerRef.current.track?.stop();
      } catch (_) {}
      audioProducerRef.current.close();
      audioProducerRef.current = null;
    }
    if (videoProducerRef.current) {
      try {
        videoProducerRef.current.track?.stop();
      } catch (_) {}
      videoProducerRef.current.close();
      videoProducerRef.current = null;
    }
    if (screenProducerRef.current) {
      try {
        screenProducerRef.current.track?.stop();
      } catch (_) {}
      screenProducerRef.current.close();
      screenProducerRef.current = null;
    }

    // Close transports
    sendTransportRef.current?.close();
    recvTransportRef.current?.close();
    sendTransportRef.current = null;
    recvTransportRef.current = null;

    // Close consumers
    for (const [, c] of consumersRef.current) {
      try {
        c.consumer.close();
      } catch (_) {}
    }
    setConsumers(new Map());
    consumersRef.current = new Map();

    // Close WebSocket
    peerRef.current?.close();
    peerRef.current = null;
    deviceRef.current = null;

    setIsConnected(false);
    setPeers([]);
    setChatMessages([]);
    setHandRaises(new Set());

    console.log("[useMeeting] Disconnect complete");
  }, [localStream]);

  // NOTE: No automatic cleanup on unmount
  // Parent component (MeetingRoom) controls disconnect lifecycle
  // This prevents React Strict Mode from auto-disconnecting during double-mount

  return {
    // State
    isConnected,
    isConnecting,
    error,
    localStream,
    isMuted,
    isVideoOff,
    isScreenSharing,
    peers,
    consumers,
    chatMessages,
    handRaises,

    // Actions
    connect,
    disconnect,
    startMedia,
    enableMic,
    disableMic,
    enableWebcam,
    disableWebcam,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    toggleHandRaise,
    sendChatMessage,
  };
}
