/**
 * Video Utility Functions
 * Handles video validation, metadata extraction, and formatting
 */

// Supported video formats
export const SUPPORTED_VIDEO_FORMATS = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/x-msvideo": ".avi",
  "video/mpeg": ".mpeg",
  "video/ogg": ".ogv",
};

// Max file size (100MB default)
export const MAX_VIDEO_SIZE_MB = 100;
export const MAX_VIDEO_SIZE_BYTES = MAX_VIDEO_SIZE_MB * 1024 * 1024;

// Video duration limits (in seconds)
export const MIN_VIDEO_DURATION = 5; // 5 seconds
export const MAX_VIDEO_DURATION = 300; // 5 minutes

/**
 * Validate video file
 * @param {File} file - Video file to validate
 * @returns {Object} Validation result { valid: boolean, error: string }
 */
export function validateVideoFile(file) {
  if (!file) {
    return { valid: false, error: "No file provided" };
  }

  // Check file type
  if (!SUPPORTED_VIDEO_FORMATS[file.type]) {
    const supportedFormats = Object.values(SUPPORTED_VIDEO_FORMATS).join(", ");
    return {
      valid: false,
      error: `Unsupported video format. Supported formats: ${supportedFormats}`,
    };
  }

  // Check file size
  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return {
      valid: false,
      error: `Video file is too large. Maximum size: ${MAX_VIDEO_SIZE_MB}MB`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Format file size to human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted size (e.g., "25.3 MB")
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return "0 B";

  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = (bytes / Math.pow(1024, i)).toFixed(1);

  return `${size} ${sizes[i]}`;
}

/**
 * Format video duration to MM:SS format
 * @param {number} seconds - Duration in seconds
 * @returns {string} Formatted duration (e.g., "05:30")
 */
export function formatVideoDuration(seconds) {
  if (!seconds || seconds === 0) return "00:00";

  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Format duration to human-readable format
 * @param {number} seconds - Duration in seconds
 * @returns {string} Human-readable duration (e.g., "5m 30s")
 */
export function formatDurationHuman(seconds) {
  if (!seconds || seconds === 0) return "0s";

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

  return parts.join(" ");
}

/**
 * Extract video metadata from file
 * @param {File} file - Video file
 * @returns {Promise<Object>} Metadata { duration, width, height, format }
 */
export async function extractVideoMetadata(file) {
  return new Promise((resolve, reject) => {
    try {
      const video = document.createElement("video");
      video.preload = "metadata";

      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);

        const metadata = {
          duration: Math.floor(video.duration),
          width: video.videoWidth,
          height: video.videoHeight,
          resolution: `${video.videoWidth}x${video.videoHeight}`,
          format: file.type.split("/")[1].toUpperCase(),
          size: file.size,
          sizeFormatted: formatFileSize(file.size),
          sizeMB: (file.size / (1024 * 1024)).toFixed(2),
        };

        resolve(metadata);
      };

      video.onerror = () => {
        reject(new Error("Failed to load video metadata"));
      };

      video.src = URL.createObjectURL(file);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Validate video duration
 * @param {number} duration - Video duration in seconds
 * @returns {Object} Validation result { valid: boolean, error: string }
 */
export function validateVideoDuration(duration) {
  if (!duration) {
    return { valid: false, error: "Could not determine video duration" };
  }

  if (duration < MIN_VIDEO_DURATION) {
    return {
      valid: false,
      error: `Video is too short. Minimum duration: ${MIN_VIDEO_DURATION} seconds`,
    };
  }

  if (duration > MAX_VIDEO_DURATION) {
    return {
      valid: false,
      error: `Video is too long. Maximum duration: ${formatDurationHuman(
        MAX_VIDEO_DURATION
      )}`,
    };
  }

  return { valid: true, error: null };
}

/**
 * Generate video thumbnail from file
 * @param {File} file - Video file
 * @param {number} timeInSeconds - Time to capture thumbnail (default: 1s)
 * @returns {Promise<Blob>} Thumbnail image blob
 */
export async function generateVideoThumbnail(file, timeInSeconds = 1) {
  return new Promise((resolve, reject) => {
    try {
      const video = document.createElement("video");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      video.onloadeddata = () => {
        video.currentTime = timeInSeconds;
      };

      video.onseeked = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            window.URL.revokeObjectURL(video.src);
            resolve(blob);
          },
          "image/jpeg",
          0.9
        );
      };

      video.onerror = () => {
        reject(new Error("Failed to generate video thumbnail"));
      };

      video.src = URL.createObjectURL(file);
      video.load();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Convert YouTube URL to embed URL
 * @param {string} url - YouTube URL
 * @returns {string|null} Embed URL or null if invalid
 */
export function getYouTubeEmbedUrl(url) {
  if (!url) return null;

  // Handle different YouTube URL formats
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
    /youtube\.com\/embed\/([^&\s]+)/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}`;
    }
  }

  return null;
}

/**
 * Convert Vimeo URL to embed URL
 * @param {string} url - Vimeo URL
 * @returns {string|null} Embed URL or null if invalid
 */
export function getVimeoEmbedUrl(url) {
  if (!url) return null;

  const match = url.match(/vimeo\.com\/(\d+)/);
  if (match && match[1]) {
    return `https://player.vimeo.com/video/${match[1]}`;
  }

  return null;
}

/**
 * Get video embed URL (supports YouTube and Vimeo)
 * @param {string} url - Video URL
 * @returns {string|null} Embed URL or original URL if not recognized
 */
export function getVideoEmbedUrl(url) {
  if (!url) return null;

  // Try YouTube
  const youtubeEmbed = getYouTubeEmbedUrl(url);
  if (youtubeEmbed) return youtubeEmbed;

  // Try Vimeo
  const vimeoEmbed = getVimeoEmbedUrl(url);
  if (vimeoEmbed) return vimeoEmbed;

  // Return original URL if not recognized
  return url;
}

/**
 * Detect video platform from URL
 * @param {string} url - Video URL
 * @returns {string} Platform name ('youtube', 'vimeo', 'direct', or 'unknown')
 */
export function detectVideoPlatform(url) {
  if (!url) return "unknown";

  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    return "youtube";
  }

  if (url.includes("vimeo.com")) {
    return "vimeo";
  }

  if (url.match(/\.(mp4|webm|mov|avi|mpeg|ogv)$/i)) {
    return "direct";
  }

  return "unknown";
}

/**
 * Check if URL is a valid video URL
 * @param {string} url - Video URL
 * @returns {boolean} True if valid video URL
 */
export function isValidVideoUrl(url) {
  if (!url) return false;

  const platform = detectVideoPlatform(url);
  return platform !== "unknown";
}

/**
 * Get video resolution label
 * @param {number} width - Video width
 * @param {number} height - Video height
 * @returns {string} Resolution label (e.g., "1080p", "720p", "4K")
 */
export function getResolutionLabel(width, height) {
  if (!width || !height) return "Unknown";

  if (height >= 2160) return "4K";
  if (height >= 1440) return "1440p";
  if (height >= 1080) return "1080p (Full HD)";
  if (height >= 720) return "720p (HD)";
  if (height >= 480) return "480p (SD)";

  return `${width}x${height}`;
}

/**
 * Get aspect ratio from dimensions
 * @param {number} width - Video width
 * @param {number} height - Video height
 * @returns {string} Aspect ratio (e.g., "16:9", "4:3")
 */
export function getAspectRatio(width, height) {
  if (!width || !height) return "Unknown";

  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);

  const ratioWidth = width / divisor;
  const ratioHeight = height / divisor;

  // Common aspect ratios
  if (ratioWidth === 16 && ratioHeight === 9) return "16:9";
  if (ratioWidth === 4 && ratioHeight === 3) return "4:3";
  if (ratioWidth === 21 && ratioHeight === 9) return "21:9";
  if (ratioWidth === 1 && ratioHeight === 1) return "1:1";

  return `${ratioWidth}:${ratioHeight}`;
}
