/**
 * RoomClient - MediaSoup client for Next.js
 *
 * Based on the working mediasoup-demo implementation (lib/meadiasoup).
 * Handles all mediasoup WebRTC connections using protoo-client for signaling.
 *
 * This is the main orchestrator for:
 * - Protoo WebSocket signaling
 * - mediasoup-client Device setup
 * - WebRTC Transports (send/receive)
 * - Producers (local audio/video/screen)
 * - Consumers (remote audio/video/screen)
 *
 * Last updated: 2026-02-12T12:00:00Z - Fixed notification handlers
 */

"use client";

import protooClient from "protoo-client";
import * as mediasoupClient from "mediasoup-client";
import { getProtooUrl } from "./config";

// Video constraints
const WEBCAM_VIDEO_CONSTRAINTS = {
  qvga: { width: { ideal: 320 }, height: { ideal: 240 } },
  vga: { width: { ideal: 640 }, height: { ideal: 480 } },
  hd: { width: { ideal: 1280 }, height: { ideal: 720 } },
};

const PC_PROPRIETARY_CONSTRAINTS = {};

/**
 * Simple logger matching the working implementation style
 */
class Logger {
  constructor(prefix) {
    this._prefix = prefix;
  }

  debug(...args) {
    console.log(`[${this._prefix}]`, ...args);
  }

  warn(...args) {
    console.warn(`[${this._prefix}]`, ...args);
  }

  error(...args) {
    console.error(`[${this._prefix}]`, ...args);
  }
}

const logger = new Logger("RoomClient");

/**
 * Event emitter for state updates
 */
class EventEmitter {
  constructor() {
    this._events = {};
  }

  on(event, listener) {
    if (!this._events[event]) {
      this._events[event] = [];
    }
    this._events[event].push(listener);
    return () => this.off(event, listener);
  }

  off(event, listener) {
    if (!this._events[event]) return;
    this._events[event] = this._events[event].filter((l) => l !== listener);
  }

  emit(event, ...args) {
    if (!this._events[event]) return;
    this._events[event].forEach((listener) => {
      try {
        listener(...args);
      } catch (err) {
        console.error(`Error in event listener for ${event}:`, err);
      }
    });
  }
}

export default class RoomClient extends EventEmitter {
  /**
   * @param {Object} params
   * @param {string} params.roomId - Meeting room ID
   * @param {string} params.peerId - Current user's profile ID
   * @param {string} params.displayName - User's display name
   * @param {boolean} [params.forceTcp=false] - Force TCP transport
   * @param {boolean} [params.produce=true] - Whether to produce media
   * @param {boolean} [params.consume=true] - Whether to consume media
   * @param {boolean} [params.useDataChannel=false] - Enable data channels
   * @param {Function} [params.getDisplayMedia] - Optional screen capture function
   */
  constructor({
    roomId,
    peerId,
    displayName,
    forceTcp = false,
    produce = true,
    consume = true,
    useDataChannel = false,
    getDisplayMedia = null,
  }) {
    super();

    logger.debug(
      'constructor() [roomId:"%s", peerId:"%s", displayName:"%s"]',
      roomId,
      peerId,
      displayName,
    );

    // Closed flag
    this._closed = false;

    // Room/peer info
    this._roomId = roomId;
    this._peerId = peerId;
    this._displayName = displayName;

    // Configuration
    this._forceTcp = forceTcp;
    this._produce = produce;
    this._consume = consume;
    this._useDataChannel = useDataChannel;
    this._getDisplayMedia = getDisplayMedia;

    // Protoo URL (using same format as working implementation)
    this._protooUrl = getProtooUrl({ roomId, peerId });

    // protoo-client Peer instance
    this._protoo = null;

    // mediasoup-client Device instance
    this._mediasoupDevice = null;

    // mediasoup Transport for sending
    this._sendTransport = null;

    // mediasoup Transport for receiving
    this._recvTransport = null;

    // Local mic mediasoup Producer
    this._micProducer = null;

    // Local webcam mediasoup Producer
    this._webcamProducer = null;

    // Local screen share mediasoup Producer
    this._shareProducer = null;

    // Chat DataProducer for DataChannel-based chat
    this._chatDataProducer = null;

    // Caption DataProducer for DataChannel-based captions
    this._captionDataProducer = null;

    // mediasoup Consumers: Map<consumerId, Consumer>
    this._consumers = new Map();

    // mediasoup DataConsumers: Map<dataConsumerId, DataConsumer>
    this._dataConsumers = new Map();

    // Peer list
    this._peers = new Map();

    // Webcam info
    this._webcam = {
      device: null,
      resolution: "hd",
    };
  }

  get closed() {
    return this._closed;
  }

  get peers() {
    return Array.from(this._peers.values());
  }

  get consumers() {
    return Array.from(this._consumers.values());
  }

  /**
   * Close the RoomClient and clean up all resources
   */
  close() {
    if (this._closed) return;

    this._closed = true;

    logger.debug("close()");

    // Close protoo Peer
    if (this._protoo) {
      this._protoo.close();
      this._protoo = null;
    }

    // Close mediasoup Transports
    if (this._sendTransport) {
      this._sendTransport.close();
      this._sendTransport = null;
    }

    if (this._recvTransport) {
      this._recvTransport.close();
      this._recvTransport = null;
    }

    // Clear producers
    this._micProducer = null;
    this._webcamProducer = null;
    this._shareProducer = null;

    // Clear consumers
    this._consumers.clear();
    this._dataConsumers.clear();
    this._peers.clear();

    this.emit("stateChange", { state: "closed" });
  }

  /**
   * Join the room - establish WebSocket connection and set up transports
   */
  async join() {
    logger.debug("join()");

    this.emit("stateChange", { state: "connecting" });

    try {
      // Create protoo WebSocket transport
      const protooTransport = new protooClient.WebSocketTransport(
        this._protooUrl,
      );

      // Create protoo Peer
      this._protoo = new protooClient.Peer(protooTransport);

      // Set up protoo event handlers
      this._setupProtooHandlers();

      // Wait for connection to open
      await new Promise((resolve, reject) => {
        let timeoutId = setTimeout(() => {
          timeoutId = null;
          reject(new Error("Connection timeout"));
        }, 10000);

        const clearAndResolve = () => {
          if (timeoutId) clearTimeout(timeoutId);
          resolve();
        };

        const clearAndReject = (error) => {
          if (timeoutId) clearTimeout(timeoutId);
          reject(error);
        };

        this._protoo.on("open", clearAndResolve);
        this._protoo.on("failed", () =>
          clearAndReject(new Error("WebSocket connection failed")),
        );
      });

      // Now join the room
      await this._joinRoom();
    } catch (error) {
      logger.error("join() failed:", error);
      this.emit("error", { error: error.message || "Connection failed" });
      this.close();
      throw error;
    }
  }

  /**
   * Internal: Set up protoo event handlers
   */
  _setupProtooHandlers() {
    this._protoo.on("open", () => {
      logger.debug('protoo "open" event');
    });

    this._protoo.on("failed", () => {
      logger.error('protoo "failed" event');
      this.emit("error", { error: "WebSocket connection failed" });
    });

    this._protoo.on("disconnected", () => {
      logger.warn('protoo "disconnected" event');

      // Close mediasoup Transports
      if (this._sendTransport) {
        this._sendTransport.close();
        this._sendTransport = null;
      }

      if (this._recvTransport) {
        this._recvTransport.close();
        this._recvTransport = null;
      }

      this.emit("disconnected");
      this.emit("stateChange", { state: "disconnected" });
    });

    this._protoo.on("close", () => {
      if (this._closed) return;
      this.close();
    });

    // Handle server requests (newConsumer, newDataConsumer)
    this._protoo.on("request", async (request, accept, reject) => {
      logger.debug(
        'protoo "request" event [method:%s, data:%o]',
        request.method,
        request.data,
      );

      switch (request.method) {
        case "newConsumer": {
          await this._handleNewConsumer(request.data, accept, reject);
          break;
        }

        case "newDataConsumer": {
          await this._handleNewDataConsumer(request.data, accept, reject);
          break;
        }

        default: {
          logger.warn("unknown protoo request.method: %s", request.method);
          reject(new Error(`Unknown request method: ${request.method}`));
        }
      }
    });

    // Handle server notifications
    this._protoo.on("notification", (notification) => {
      logger.debug(
        'protoo "notification" event [method:%s, data:%o]',
        notification.method,
        notification.data,
      );

      switch (notification.method) {
        case "newPeer": {
          // Handle various field name formats from server
          const data = notification.data;
          const id = data.id || data.peerId;
          const displayName =
            data.displayName || data.display_name || data.name || "";
          const device = data.device || {};

          logger.debug(
            "newPeer: id=%s, displayName=%s, raw data:",
            id,
            displayName || "(none)",
            JSON.stringify(data),
          );

          this._peers.set(id, { id, displayName, device });
          this.emit("newPeer", { peerId: id, displayName, device });
          break;
        }

        case "peerClosed": {
          const { peerId } = notification.data;
          this._peers.delete(peerId);
          this.emit("peerClosed", { peerId });
          break;
        }

        case "peerDisplayNameChanged": {
          const { peerId, displayName } = notification.data;
          const peer = this._peers.get(peerId);
          if (peer) {
            peer.displayName = displayName;
            this.emit("peerDisplayNameChanged", { peerId, displayName });
          }
          break;
        }

        case "consumerClosed": {
          const { consumerId } = notification.data;
          const consumer = this._consumers.get(consumerId);
          if (consumer) {
            consumer.close();
            this._consumers.delete(consumerId);
            this.emit("consumerClosed", { consumerId });
          }
          break;
        }

        case "consumerPaused": {
          const { consumerId } = notification.data;
          const consumer = this._consumers.get(consumerId);
          if (consumer) {
            consumer.pause();
            this.emit("consumerPaused", { consumerId });
          }
          break;
        }

        case "consumerResumed": {
          const { consumerId } = notification.data;
          const consumer = this._consumers.get(consumerId);
          if (consumer) {
            consumer.resume();
            this.emit("consumerResumed", { consumerId });
          }
          break;
        }

        case "producerScore": {
          const { producerId, score } = notification.data;
          this.emit("producerScore", { producerId, score });
          break;
        }

        case "consumerScore": {
          const { consumerId, score } = notification.data;
          this.emit("consumerScore", { consumerId, score });
          break;
        }

        case "dataConsumerClosed": {
          const { dataConsumerId } = notification.data;
          const dataConsumer = this._dataConsumers.get(dataConsumerId);
          if (dataConsumer) {
            dataConsumer.close();
            this._dataConsumers.delete(dataConsumerId);
            this.emit("dataConsumerClosed", { dataConsumerId });
          }
          break;
        }

        case "activeSpeaker": {
          const { peerId } = notification.data;
          this.emit("activeSpeaker", { peerId });
          break;
        }

        case "speakingPeers": {
          const { peerVolumes } = notification.data;
          const peerIds = peerVolumes ? peerVolumes.map((pv) => pv.peerId) : [];
          this.emit("speakingPeers", { peerIds, peerVolumes });
          break;
        }

        // Producer pause/resume notifications (for tracking remote mute state)
        case "producerPaused": {
          const { producerId } = notification.data;
          logger.debug("producerPaused: producerId=%s", producerId);
          // Find which consumer uses this producer and pause it
          for (const [, consumer] of this._consumers) {
            if (consumer.producerId === producerId) {
              consumer.pause();
              this.emit("consumerPaused", { consumerId: consumer.id });
            }
          }
          break;
        }

        case "producerResumed": {
          const { producerId } = notification.data;
          logger.debug("producerResumed: producerId=%s", producerId);
          // Find which consumer uses this producer and resume it
          for (const [, consumer] of this._consumers) {
            if (consumer.producerId === producerId) {
              consumer.resume();
              this.emit("consumerResumed", { consumerId: consumer.id });
            }
          }
          break;
        }

        case "downlinkBwe": {
          // Bandwidth estimation - just emit for debugging
          this.emit("downlinkBwe", notification.data);
          break;
        }

        case "chatMessage": {
          this.emit("chatMessage", notification.data);
          break;
        }

        case "handRaise": {
          this.emit("handRaise", notification.data);
          break;
        }

        case "caption": {
          // Receive caption from another peer via protoo notify
          logger.debug(
            "📨 Caption notification received from peer %s: '%s' (via protoo notify)",
            notification.data?.peerId?.substring(0, 8),
            notification.data?.text?.substring(0, 30),
          );
          logger.debug("📡 Emitting 'caption' event from notification");
          this.emit("caption", notification.data);
          break;
        }

        default: {
          logger.debug("unknown notification method: %s", notification.method);
        }
      }
    });
  }

  /**
   * Internal: Join the room after WebSocket is connected
   * This is the core method that sets up mediasoup transports
   */
  async _joinRoom() {
    logger.debug("_joinRoom()");

    try {
      // Create mediasoup Device using factory method (important!)
      // The factory method properly initializes the device based on browser capabilities
      this._mediasoupDevice = new mediasoupClient.Device();

      // Get router RTP capabilities from server
      const { routerRtpCapabilities } = await this._protoo.request(
        "getRouterRtpCapabilities",
      );

      logger.debug("Router RTP capabilities received");

      // Load the device with router capabilities
      await this._mediasoupDevice.load({ routerRtpCapabilities });

      logger.debug(
        "Device loaded, handler: %s",
        this._mediasoupDevice.handlerName,
      );

      // Create Send Transport (for producing audio/video)
      if (this._produce) {
        const transportInfo = await this._protoo.request(
          "createWebRtcTransport",
          {
            forceTcp: this._forceTcp,
            sctpCapabilities: this._useDataChannel
              ? this._mediasoupDevice.sctpCapabilities
              : undefined,
            appData: {
              direction: "producer",
            },
          },
        );

        const {
          transportId,
          iceParameters,
          iceCandidates,
          dtlsParameters,
          sctpParameters,
        } = transportInfo;

        this._sendTransport = this._mediasoupDevice.createSendTransport({
          id: transportId,
          iceParameters,
          iceCandidates,
          dtlsParameters: {
            ...dtlsParameters,
            role: "auto",
          },
          sctpParameters,
          iceServers: [],
          proprietaryConstraints: PC_PROPRIETARY_CONSTRAINTS,
        });

        // Handle connect event (DTLS handshake)
        this._sendTransport.on(
          "connect",
          ({ dtlsParameters: dtlsParams }, callback, errback) => {
            this._protoo
              .request("connectWebRtcTransport", {
                transportId: this._sendTransport.id,
                dtlsParameters: dtlsParams,
              })
              .then(callback)
              .catch(errback);
          },
        );

        // Handle produce event (when producing media)
        this._sendTransport.on(
          "produce",
          async ({ kind, rtpParameters, appData }, callback, errback) => {
            try {
              const { producerId } = await this._protoo.request("produce", {
                transportId: this._sendTransport.id,
                kind,
                rtpParameters,
                appData,
              });

              callback({ id: producerId });
            } catch (error) {
              errback(error);
            }
          },
        );

        // Handle producedata event (for data channels)
        this._sendTransport.on(
          "producedata",
          async (
            { sctpStreamParameters, label, protocol, appData },
            callback,
            errback,
          ) => {
            try {
              const { dataProducerId } = await this._protoo.request(
                "produceData",
                {
                  transportId: this._sendTransport.id,
                  sctpStreamParameters,
                  label,
                  protocol,
                  appData,
                },
              );

              callback({ id: dataProducerId });
            } catch (error) {
              errback(error);
            }
          },
        );

        // Connection state monitoring
        this._sendTransport.on("connectionstatechange", (state) => {
          logger.debug("Send transport connection state: %s", state);
          if (state === "failed") {
            this.emit("error", { error: "Send transport connection failed" });
          }
        });

        logger.debug("Send transport created");
      }

      // Create Receive Transport (for consuming audio/video)
      if (this._consume) {
        const transportInfo = await this._protoo.request(
          "createWebRtcTransport",
          {
            forceTcp: this._forceTcp,
            sctpCapabilities: this._useDataChannel
              ? this._mediasoupDevice.sctpCapabilities
              : undefined,
            appData: {
              direction: "consumer",
            },
          },
        );

        const {
          transportId,
          iceParameters,
          iceCandidates,
          dtlsParameters,
          sctpParameters,
        } = transportInfo;

        this._recvTransport = this._mediasoupDevice.createRecvTransport({
          id: transportId,
          iceParameters,
          iceCandidates,
          dtlsParameters: {
            ...dtlsParameters,
            role: "auto",
          },
          sctpParameters,
          iceServers: [],
        });

        // Handle connect event
        this._recvTransport.on(
          "connect",
          ({ dtlsParameters: dtlsParams }, callback, errback) => {
            this._protoo
              .request("connectWebRtcTransport", {
                transportId: this._recvTransport.id,
                dtlsParameters: dtlsParams,
              })
              .then(callback)
              .catch(errback);
          },
        );

        // Connection state monitoring
        this._recvTransport.on("connectionstatechange", (state) => {
          logger.debug("Recv transport connection state: %s", state);
        });

        logger.debug("Recv transport created");
      }

      // Join the room
      const { peers } = await this._protoo.request("join", {
        displayName: this._displayName,
        device: { name: "SHEconomy Web" },
        rtpCapabilities: this._consume
          ? this._mediasoupDevice.rtpCapabilities
          : undefined,
        sctpCapabilities:
          this._useDataChannel && this._consume
            ? this._mediasoupDevice.sctpCapabilities
            : undefined,
      });

      logger.debug("Joined room with %d peers", peers.length);

      // Add existing peers with robust field name handling
      for (const peer of peers) {
        logger.debug("Processing existing peer:", JSON.stringify(peer));
        const peerId = peer.id || peer.peerId;
        const displayName =
          peer.displayName || peer.display_name || peer.name || "";
        const device = peer.device || {};

        this._peers.set(peerId, { id: peerId, displayName, device });
      }

      this.emit("stateChange", { state: "connected" });
      this.emit("joined", { peers: this.peers });
    } catch (error) {
      logger.error("_joinRoom() failed:", error);
      throw error;
    }
  }

  /**
   * Handle newConsumer request from server
   */
  async _handleNewConsumer(data, accept, reject) {
    if (!this._consume) {
      reject(403, "I do not want to consume");
      return;
    }

    const {
      peerId,
      producerId,
      consumerId,
      id,
      kind,
      rtpParameters,
      type,
      producerPaused,
      appData = {},
    } = data;

    // Use consumerId if provided, otherwise fall back to id
    const consumerIdToUse = consumerId || id;

    if (!consumerIdToUse) {
      reject(new Error("Missing consumer id"));
      return;
    }

    try {
      const consumer = await this._recvTransport.consume({
        id: consumerIdToUse,
        producerId,
        kind,
        rtpParameters,
        streamId: `${peerId}-${appData.source === "screen" ? "screen" : "audio-video"}`,
        appData: { ...appData, peerId },
      });

      // Try to get displayName from our peer list if not in appData
      const peer = this._peers.get(peerId);
      const displayName = appData.displayName || peer?.displayName;

      logger.debug(
        "Consumer created: kind=%s, peerId=%s, displayName=%s (from %s)",
        kind,
        peerId,
        displayName || "(unknown)",
        appData.displayName ? "appData" : peer ? "peer list" : "fallback",
      );

      // Store the consumer
      this._consumers.set(consumer.id, consumer);

      // Handle consumer events
      consumer.on("transportclose", () => {
        this._consumers.delete(consumer.id);
        this.emit("consumerClosed", { consumerId: consumer.id });
      });

      // Accept the request - important to do BEFORE resuming
      accept();

      // Emit event for UI to handle - include displayName from peer list if available
      this.emit("newConsumer", {
        consumer,
        consumerId: consumer.id,
        peerId,
        producerId,
        kind,
        producerPaused,
        appData: { ...appData, displayName }, // Merge displayName into appData
        track: consumer.track,
      });

      logger.debug("Consumer created: %s from peer: %s", kind, peerId);
    } catch (error) {
      logger.error("newConsumer failed:", error);
      reject(error);
    }
  }

  /**
   * Handle newDataConsumer request from server
   */
  async _handleNewDataConsumer(data, accept, reject) {
    if (!this._consume) {
      reject(403, "I do not want to consume");
      return;
    }

    if (!this._useDataChannel) {
      reject(403, "DataChannels not enabled");
      return;
    }

    const {
      peerId,
      dataProducerId,
      dataConsumerId,
      id,
      sctpStreamParameters,
      label,
      protocol,
      appData = {},
    } = data;

    // Use dataConsumerId if provided, otherwise fall back to id
    const dataConsumerIdToUse = dataConsumerId || id;

    if (!dataConsumerIdToUse) {
      reject(new Error("Missing data consumer id"));
      return;
    }

    try {
      const dataConsumer = await this._recvTransport.consumeData({
        id: dataConsumerIdToUse,
        dataProducerId,
        sctpStreamParameters,
        label,
        protocol,
        appData: { ...appData, peerId },
      });

      this._dataConsumers.set(dataConsumer.id, dataConsumer);

      dataConsumer.on("transportclose", () => {
        this._dataConsumers.delete(dataConsumer.id);
      });

      dataConsumer.on("message", (message) => {
        this.emit("dataMessage", {
          dataConsumerId: dataConsumer.id,
          label,
          message,
        });

        if (label === "chat") {
          const text =
            typeof message === "string"
              ? message
              : message instanceof ArrayBuffer
                ? new TextDecoder("utf-8").decode(message)
                : String(message);

          this.emit("chatMessage", {
            peerId,
            message: text,
          });
        }

        // Handle caption data channel messages
        if (label === "caption") {
          logger.debug("📨 Caption DataChannel message received from peer %s", peerId);

          try {
            const text =
              typeof message === "string"
                ? message
                : message instanceof ArrayBuffer
                  ? new TextDecoder("utf-8").decode(message)
                  : String(message);

            logger.debug("Caption raw message: %s", text.substring(0, 50));

            const captionData = JSON.parse(text);
            logger.debug(
              "✅ Caption parsed - from peer %s: '%s' (final: %s)",
              captionData.peerId?.substring(0, 8),
              captionData.text?.substring(0, 30),
              captionData.isFinal,
            );

            const captionEvent = {
              peerId: captionData.peerId || peerId,
              text: captionData.text,
              isFinal: captionData.isFinal,
              language: captionData.language,
              displayName: captionData.displayName,
              timestamp: captionData.timestamp || Date.now(),
            };

            logger.debug("📡 Emitting 'caption' event:", captionEvent);
            this.emit("caption", captionEvent);
          } catch (err) {
            logger.warn("❌ Failed to parse caption data:", err.message);
          }
        }
      });

      accept();

      this.emit("newDataConsumer", {
        dataConsumer,
        dataConsumerId: dataConsumer.id,
        peerId,
        label,
      });
    } catch (error) {
      logger.error("newDataConsumer failed:", error);
      reject(error);
    }
  }

  // ============================================================
  // MEDIA CONTROL METHODS
  // ============================================================

  /**
   * Enable microphone
   */
  async enableMic() {
    logger.debug("enableMic()");

    if (this._micProducer) {
      logger.warn("Mic already enabled");
      return;
    }

    if (!this._mediasoupDevice?.canProduce("audio")) {
      logger.error("Cannot produce audio");
      return;
    }

    if (!this._sendTransport || this._sendTransport.closed) {
      logger.error("Send transport not available");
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

      const track = stream.getAudioTracks()[0];

      this._micProducer = await this._sendTransport.produce({
        track,
        codecOptions: {
          opusStereo: false,
          opusDtx: true,
          opusFec: true,
          opusNack: true,
        },
        appData: {
          source: "mic",
          displayName: this._displayName,
        },
      });

      this._micProducer.on("transportclose", () => {
        this._micProducer = null;
        this.emit("micClosed");
      });

      this._micProducer.on("trackended", () => {
        this.disableMic();
      });

      this.emit("micEnabled", {
        producer: this._micProducer,
        track,
      });

      logger.debug("Mic enabled with producer ID: %s", this._micProducer.id);
    } catch (error) {
      logger.error("enableMic() failed:", error);
      throw error;
    }
  }

  /**
   * Disable microphone
   */
  async disableMic() {
    logger.debug("disableMic()");

    if (!this._micProducer) return;

    const producerId = this._micProducer.id;

    this._micProducer.close();

    try {
      await this._protoo.request("closeProducer", { producerId });
    } catch (error) {
      logger.warn("closeProducer (mic) error:", error);
    }

    this._micProducer = null;
    this.emit("micDisabled");
  }

  /**
   * Mute microphone (pause producer locally)
   * Note: Server will detect RTP stop automatically via speakingPeers notification
   * v2 - Local pause only, no server request
   */
  async muteMic() {
    logger.debug("muteMic() v2 - local only");

    if (!this._micProducer) {
      logger.warn("muteMic: no mic producer");
      return;
    }

    if (this._micProducer.paused) {
      logger.debug("muteMic: already paused");
      return;
    }

    // Just pause locally - no server request needed
    // Server detects RTP stop via speakingPeers notification
    this._micProducer.pause();

    this.emit("micMuted");
    logger.debug("Mic muted successfully (local pause only)");
  }

  /**
   * Unmute microphone (resume producer locally)
   * Note: Server will detect RTP start automatically via speakingPeers notification
   * v2 - Local resume only, no server request
   */
  async unmuteMic() {
    logger.debug("unmuteMic() v2 - local only");

    if (!this._micProducer) {
      logger.warn("unmuteMic: no mic producer");
      return;
    }

    if (!this._micProducer.paused) {
      logger.debug("unmuteMic: already active");
      return;
    }

    // Just resume locally - no server request needed
    // Server detects RTP start via speakingPeers notification
    this._micProducer.resume();

    this.emit("micUnmuted");
    logger.debug("Mic unmuted successfully (local resume only)");
  }

  /**
   * Enable webcam
   */
  async enableWebcam() {
    logger.debug("enableWebcam()");

    if (this._webcamProducer) {
      logger.warn("Webcam already enabled");
      return;
    }

    if (!this._mediasoupDevice?.canProduce("video")) {
      logger.error("Cannot produce video");
      return;
    }

    if (!this._sendTransport || this._sendTransport.closed) {
      logger.error("Send transport not available");
      return;
    }

    try {
      const resolution = this._webcam.resolution || "hd";
      const constraints = WEBCAM_VIDEO_CONSTRAINTS[resolution];

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          ...constraints,
          frameRate: { ideal: 30 },
        },
      });

      const track = stream.getVideoTracks()[0];

      this._webcamProducer = await this._sendTransport.produce({
        track,
        codecOptions: {
          videoGoogleStartBitrate: 1000,
        },
        appData: {
          source: "webcam",
          displayName: this._displayName,
        },
      });

      this._webcamProducer.on("transportclose", () => {
        this._webcamProducer = null;
        this.emit("webcamClosed");
      });

      this._webcamProducer.on("trackended", () => {
        this.disableWebcam();
      });

      this.emit("webcamEnabled", {
        producer: this._webcamProducer,
        track,
      });

      logger.debug(
        "Webcam enabled with producer ID: %s",
        this._webcamProducer.id,
      );
    } catch (error) {
      logger.error("enableWebcam() failed:", error);
      throw error;
    }
  }

  /**
   * Disable webcam
   */
  async disableWebcam() {
    logger.debug("disableWebcam()");

    if (!this._webcamProducer) return;

    const producerId = this._webcamProducer.id;

    // Stop the track to turn off camera light
    try {
      this._webcamProducer.track?.stop();
    } catch (err) {
      // Ignore
    }

    this._webcamProducer.close();

    try {
      await this._protoo.request("closeProducer", { producerId });
    } catch (error) {
      logger.warn("closeProducer (webcam) error:", error);
    }

    this._webcamProducer = null;
    this.emit("webcamDisabled");
  }

  /**
   * Enable screen sharing
   */
  async enableScreenShare() {
    logger.debug("enableScreenShare()");

    if (this._shareProducer) {
      logger.warn("Screen sharing already enabled");
      return;
    }

    if (!this._mediasoupDevice?.canProduce("video")) {
      logger.error("Cannot produce video");
      return;
    }

    const sendTransport = this._sendTransport;

    if (!sendTransport || sendTransport.closed) {
      const error = new Error("Send transport not available for screen share");
      logger.error(error);
      throw error;
    }

    try {
      const hasNavigatorDisplayMedia =
        typeof navigator !== "undefined" &&
        navigator.mediaDevices &&
        navigator.mediaDevices.getDisplayMedia;

      const getDisplayMedia =
        this._getDisplayMedia ||
        (hasNavigatorDisplayMedia
          ? (constraints) => navigator.mediaDevices.getDisplayMedia(constraints)
          : null);

      if (!getDisplayMedia) {
        const error = new Error(
          "Screen sharing is not supported in this environment",
        );
        logger.error(error);
        throw error;
      }

      const stream = await getDisplayMedia({
        video: {
          cursor: "always",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 },
        },
        audio: false,
      });

      const track = stream.getVideoTracks()[0];

      const transportForShare = this._shareProducer
        ? null
        : this._sendTransport;
      if (!transportForShare || transportForShare.closed) {
        const error = new Error(
          "Send transport became unavailable for screen share",
        );
        logger.error(error);
        throw error;
      }

      this._shareProducer = await transportForShare.produce({
        track,
        codecOptions: {
          videoGoogleStartBitrate: 1000,
        },
        appData: {
          source: "screen",
          type: "screen",
          isWeb: true,
          displayName: this._displayName,
        },
      });

      this._shareProducer.on("transportclose", () => {
        this._shareProducer = null;
        this.emit("screenShareClosed");
      });

      this._shareProducer.on("trackended", () => {
        this.disableScreenShare();
      });

      // Native browser stop button handling
      track.onended = () => {
        this.disableScreenShare();
      };

      this.emit("screenShareEnabled", {
        producer: this._shareProducer,
        track,
      });

      logger.debug(
        "Screen share enabled with producer ID: %s",
        this._shareProducer.id,
      );
    } catch (error) {
      logger.error("enableScreenShare() failed:", error);
      throw error;
    }
  }

  /**
   * Disable screen sharing
   */
  async disableScreenShare() {
    logger.debug("disableScreenShare()");

    if (!this._shareProducer) return;

    const producerId = this._shareProducer.id;

    // Stop the track
    try {
      this._shareProducer.track?.stop();
    } catch (err) {
      // Ignore
    }

    this._shareProducer.close();

    try {
      await this._protoo.request("closeProducer", { producerId });
    } catch (error) {
      logger.warn("closeProducer (screen) error:", error);
    }

    this._shareProducer = null;
    this.emit("screenShareDisabled");
  }

  // ============================================================
  // UTILITY METHODS
  // ============================================================

  async enableChatDataProducer() {
    if (!this._useDataChannel) {
      return;
    }

    if (this._chatDataProducer) {
      return;
    }

    if (!this._sendTransport || this._sendTransport.closed) {
      logger.error("enableChatDataProducer() | send transport not available");
      return;
    }

    try {
      this._chatDataProducer = await this._sendTransport.produceData({
        ordered: true,
        label: "chat",
        priority: "medium",
        appData: { channel: "chat" },
      });

      this._chatDataProducer.on("transportclose", () => {
        this._chatDataProducer = null;
      });

      this._chatDataProducer.on("open", () => {
        logger.debug('chat DataProducer "open" event');
      });

      this._chatDataProducer.on("close", () => {
        logger.error('chat DataProducer "close" event');
        this._chatDataProducer = null;
      });

      this._chatDataProducer.on("error", (error) => {
        logger.error('chat DataProducer "error" event:', error);
      });

      this._chatDataProducer.on("bufferedamountlow", () => {
        logger.debug('chat DataProducer "bufferedamountlow" event');
      });
    } catch (error) {
      logger.error("enableChatDataProducer() failed:", error);
      throw error;
    }
  }

  /**
   * Enable caption DataProducer for sending captions via DataChannel
   */
  async enableCaptionDataProducer() {
    logger.debug("📝 enableCaptionDataProducer() called");

    if (!this._useDataChannel) {
      logger.warn("⚠️ DataChannel disabled, cannot create caption producer");
      return;
    }

    if (this._captionDataProducer) {
      logger.debug("✅ Caption DataProducer already exists");
      return;
    }

    if (!this._sendTransport || this._sendTransport.closed) {
      logger.error("❌ enableCaptionDataProducer() | send transport not available");
      return;
    }

    logger.debug("🚀 Creating caption DataProducer...");

    try {
      this._captionDataProducer = await this._sendTransport.produceData({
        ordered: false, // Captions can arrive out of order, prioritize speed
        maxRetransmits: 1, // Fast delivery, minimal retries
        label: "caption",
        priority: "high",
        appData: { channel: "caption" },
      });

      this._captionDataProducer.on("transportclose", () => {
        logger.debug("Caption DataProducer transportclose");
        this._captionDataProducer = null;
      });

      this._captionDataProducer.on("open", () => {
        logger.debug('✅ caption DataProducer "open" event - ready to send!');
      });

      this._captionDataProducer.on("close", () => {
        logger.debug('caption DataProducer "close" event');
        this._captionDataProducer = null;
      });

      this._captionDataProducer.on("error", (error) => {
        logger.error('❌ caption DataProducer "error" event:', error);
      });

      logger.debug("✅ Caption DataProducer created successfully, ID:", this._captionDataProducer.id);
    } catch (error) {
      logger.error("❌ enableCaptionDataProducer() failed:", error);
      throw error;
    }
  }

  async sendChatMessage(message) {
    if (!this._protoo || this._protoo.closed) return;

    const payload = {
      message,
      peerId: this._peerId,
      displayName: this._displayName,
    };

    try {
      await this._protoo.notify("chatMessage", payload);
    } catch (error) {
      logger.warn("sendChatMessage error:", error);
    }
  }

  /**
   * Toggle hand raise status
   */
  async toggleHandRaise(raised) {
    if (!this._protoo || this._protoo.closed) return;

    try {
      await this._protoo.notify("handRaise", { raised });
    } catch (error) {
      logger.warn("toggleHandRaise error:", error);
    }
  }

  /**
   * Send caption text to other peers via DataChannel
   * @param {string} text - Caption text
   * @param {boolean} isFinal - Whether this is a final transcript
   * @param {string} language - Source language code
   */
  async sendCaption(text, isFinal = false, language = "en") {
    logger.debug(
      "📤 sendCaption called: text='%s', isFinal=%s, lang=%s, peerId=%s",
      text?.substring(0, 30),
      isFinal,
      language,
      this._peerId?.substring(0, 8),
    );

    // Try DataChannel first (preferred - server relays automatically)
    if (this._captionDataProducer && !this._captionDataProducer.closed) {
      logger.debug("Using DataChannel for caption (producer exists and open)");

      const payload = JSON.stringify({
        text,
        isFinal,
        language,
        peerId: this._peerId,
        displayName: this._displayName,
        timestamp: Date.now(),
      });

      try {
        this._captionDataProducer.send(payload);
        logger.debug(
          "✅ Caption sent via DataChannel: %s (final: %s)",
          text.substring(0, 30),
          isFinal,
        );
        return;
      } catch (error) {
        logger.warn("❌ DataChannel send failed, falling back to notify:", error.message);
      }
    } else {
      logger.warn(
        "⚠️ Caption DataProducer not available (exists: %s, closed: %s)",
        !!this._captionDataProducer,
        this._captionDataProducer?.closed,
      );
    }

    // Fallback to protoo notify (may not be broadcast by server)
    if (!this._protoo || this._protoo.closed) {
      logger.warn("❌ sendCaption: no transport available (protoo closed or null)");
      return;
    }

    logger.debug("Using protoo notify for caption");
    const payload = {
      text,
      isFinal,
      language,
      peerId: this._peerId,
      displayName: this._displayName,
      timestamp: Date.now(),
    };

    try {
      await this._protoo.notify("caption", payload);
      logger.debug(
        "✅ Caption sent via notify: %s (final: %s)",
        text.substring(0, 30),
        isFinal,
      );
    } catch (error) {
      logger.warn("❌ sendCaption notify error:", error);
    }
  }

  /**
   * Get current state info
   */
  getState() {
    return {
      closed: this._closed,
      connected: !!this._protoo && !this._protoo.closed,
      hasMic: !!this._micProducer,
      hasWebcam: !!this._webcamProducer,
      hasScreenShare: !!this._shareProducer,
      isMicMuted: this._micProducer?.paused ?? true,
      peers: this.peers,
      consumers: this.consumers,
    };
  }
}
