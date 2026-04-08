/**
 * MediaSoup Server Configuration
 *
 * Configuration for connecting to the external MediaSoup SFU server.
 * Uses the same URL format as the working mediasoup-demo implementation.
 */

import qs from "qs";

// Server configuration - can be overridden via environment variables
export const protooPort = parseInt(
  process.env.NEXT_PUBLIC_MEDIASOUP_PORT || "443",
  10,
);

export const hostname =
  process.env.NEXT_PUBLIC_MEDIASOUP_HOSTNAME || "54.251.142.118.nip.io";

export const protocol = process.env.NEXT_PUBLIC_MEDIASOUP_PROTOCOL || "wss";

/**
 * Build the protoo WebSocket URL for the MediaSoup server.
 *
 * NOTE: This uses the same format as the working mediasoup-demo:
 * `${protocol}://${hostname}:${protooPort}/?${query}`
 *
 * Only roomId and peerId are required. Token is NOT included as
 * the server doesn't expect it in the URL.
 *
 * @param {Object} params
 * @param {string} params.roomId - Meeting UUID
 * @param {string} params.peerId - User UUID (profile ID)
 * @param {number} [params.consumerReplicas] - Optional consumer replicas
 * @param {boolean} [params.usePipeTransports] - Optional pipe transports flag
 * @returns {string} WebSocket URL
 */
export function getProtooUrl(params) {
  // Only include params that the server expects
  const cleanParams = {
    roomId: params.roomId,
    peerId: params.peerId,
  };

  // Optional params
  if (params.consumerReplicas !== undefined) {
    cleanParams.consumerReplicas = params.consumerReplicas;
  }
  if (params.usePipeTransports !== undefined) {
    cleanParams.usePipeTransports = params.usePipeTransports;
  }

  const query = qs.stringify(cleanParams);

  return `${protocol}://${hostname}:${protooPort}/?${query}`;
}
