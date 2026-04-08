/**
 * SpeechRecognitionService - Browser-based speech-to-text
 *
 * Uses Web Speech API to transcribe local user's speech.
 * Loosely coupled - can be enabled/disabled independently of other features.
 */

class SpeechRecognitionService {
  constructor() {
    this._recognition = null;
    this._isSupported = false;
    this._isListening = false;
    this._isStarting = false;
    this._isStopping = false;
    this._onTranscript = null;
    this._onError = null;
    this._language = "en-US";
    this._restartTimeout = null;
    this._manualStop = false;
    this._pendingRestart = false;
    this._networkErrorCount = 0;
    this._maxNetworkRetries = 5;
    this._lastSuccessTime = 0;
    this._restartScheduledByError = false;

    // Check browser support
    if (typeof window !== "undefined") {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      this._isSupported = !!SpeechRecognition;

      if (this._isSupported) {
        this._recognition = new SpeechRecognition();
        this._setupRecognition();
      }
    }
  }

  get isSupported() {
    return this._isSupported;
  }

  get isListening() {
    return this._isListening;
  }

  get language() {
    return this._language;
  }

  /**
   * Configure recognition settings
   */
  _setupRecognition() {
    if (!this._recognition) return;

    // Continuous recognition for live captions
    this._recognition.continuous = true;
    this._recognition.interimResults = true;
    this._recognition.maxAlternatives = 1;
    this._recognition.lang = this._language;

    // Request microphone access with high quality for better sensitivity
    if (this._recognition.audioContext) {
      try {
        // Some browsers support audio context configuration
        this._recognition.audioContext.resume();
      } catch (e) {
        // Not all browsers support this
      }
    }

    // Handle results
    this._recognition.onresult = (event) => {
      if (!event.results.length) return;

      // Reset network error count on successful result
      this._networkErrorCount = 0;
      this._lastSuccessTime = Date.now();

      const result = event.results[event.results.length - 1];
      const transcript = result[0].transcript.trim();
      const isFinal = result.isFinal;

      if (transcript && this._onTranscript) {
        this._onTranscript({
          text: transcript,
          isFinal,
          timestamp: Date.now(),
        });
      }
    };

    // Handle errors
    this._recognition.onerror = (event) => {
      console.warn("[SpeechRecognition] Error:", event.error);

      // Don't treat these as fatal - just restart quickly
      if (event.error === "aborted" || event.error === "no-speech") {
        console.log("[SpeechRecognition] Non-fatal error, will auto-restart");
        return;
      }

      // Network errors - use exponential backoff
      if (event.error === "network" || event.error === "service-not-allowed") {
        this._networkErrorCount++;
        this._isListening = false;

        if (this._networkErrorCount >= this._maxNetworkRetries) {
          console.error(
            "[SpeechRecognition] Too many network errors, stopping. Check internet connection.",
          );
          if (this._onError) {
            this._onError("Network error - check your internet connection");
          }
          this._manualStop = true;
          return;
        }

        // Exponential backoff: 1s, 2s, 4s, 8s, 16s
        const delay = Math.min(
          1000 * Math.pow(2, this._networkErrorCount - 1),
          16000,
        );
        console.log(
          `[SpeechRecognition] Network error #${this._networkErrorCount}, retrying in ${delay}ms`,
        );

        if (!this._manualStop) {
          this._restartScheduledByError = true;
          this._restartTimeout = setTimeout(() => {
            this._restartTimeout = null;
            this._restartScheduledByError = false;
            this.start();
          }, delay);
        }
        return;
      }

      // Audio capture errors - may need user to speak louder
      if (event.error === "audio-capture") {
        console.log(
          "[SpeechRecognition] Audio capture issue - check microphone",
        );
        return;
      }

      // Other errors - notify user
      if (this._onError) {
        this._onError(event.error);
      }
    };

    // Auto-restart on end (unless manually stopped)
    this._recognition.onend = () => {
      console.log("[SpeechRecognition] Recognition ended");
      this._isListening = false;
      this._isStarting = false;
      this._isStopping = false;

      // If we had a successful recognition recently, reset network error count
      if (Date.now() - this._lastSuccessTime < 5000) {
        this._networkErrorCount = 0;
      }

      // Handle pending restart (from language change)
      if (this._pendingRestart) {
        console.log(
          "[SpeechRecognition] Pending restart detected, restarting now",
        );
        this._pendingRestart = false;
        this._restartTimeout = setTimeout(() => {
          this._restartTimeout = null;
          this.start();
        }, 100);
        return;
      }

      // Network error retry already scheduled via onerror backoff.
      // Avoid immediate onend restart loop that can flood the service.
      if (this._restartScheduledByError) {
        console.log("[SpeechRecognition] Waiting for network backoff restart");
        return;
      }

      // Auto-restart if not manually stopped (with reasonable delay)
      if (!this._manualStop) {
        console.log("[SpeechRecognition] Auto-restarting recognition");
        this._restartTimeout = setTimeout(() => {
          this._restartTimeout = null;
          if (!this._manualStop) {
            this.start();
          }
        }, 300); // 300ms delay to prevent overwhelming the service
      }
    };
  }

  /**
   * Set callback for transcript results
   * @param {Function} callback - (transcript: {text, isFinal, timestamp}) => void
   */
  onTranscript(callback) {
    this._onTranscript = callback;
  }

  /**
   * Set callback for errors
   * @param {Function} callback - (error: string) => void
   */
  onError(callback) {
    this._onError = callback;
  }

  /**
   * Set recognition language
   * @param {string} lang - BCP 47 language tag (e.g., 'en-US', 'es-ES', 'hi-IN')
   */
  setLanguage(lang) {
    if (this._language === lang) return;

    this._language = lang;
    if (this._recognition) {
      this._recognition.lang = lang;

      // If currently listening, schedule restart after stop completes
      if (this._isListening || this._isStarting) {
        this._pendingRestart = true;
        this._manualStop = false;
        this.stop();
      }
    }
  }

  /**
   * Start speech recognition
   */
  start() {
    if (!this._isSupported) {
      console.warn("[SpeechRecognition] Not supported in this browser");
      return false;
    }

    // Clear any pending restart timeout
    if (this._restartTimeout) {
      clearTimeout(this._restartTimeout);
      this._restartTimeout = null;
    }
    this._restartScheduledByError = false;

    // Prevent multiple start attempts
    if (this._isListening || this._isStarting) {
      return true;
    }

    // Wait if currently stopping
    if (this._isStopping) {
      this._pendingRestart = true;
      return true;
    }

    try {
      this._manualStop = false;
      this._isStarting = true;
      this._recognition.start();
      this._isListening = true;
      this._isStarting = false;
      console.log("[SpeechRecognition] Started, language:", this._language);
      return true;
    } catch (err) {
      this._isStarting = false;
      this._isListening = false;

      // Handle "already started" error gracefully
      if (err.message?.includes("already started")) {
        console.log("[SpeechRecognition] Already running");
        this._isListening = true;
        return true;
      }

      console.error("[SpeechRecognition] Start failed:", err);
      return false;
    }
  }

  /**
   * Stop speech recognition
   */
  stop() {
    if (!this._recognition) return;

    // Clear any pending restart timeout
    if (this._restartTimeout) {
      clearTimeout(this._restartTimeout);
      this._restartTimeout = null;
    }
    this._restartScheduledByError = false;

    // Already stopped
    if (!this._isListening && !this._isStarting) {
      return;
    }

    this._manualStop = true;
    this._isStopping = true;

    try {
      this._recognition.stop();
      console.log("[SpeechRecognition] Stopping...");
    } catch (err) {
      // Reset state if stop fails
      this._isStopping = false;
      this._isListening = false;
    }
  }

  /**
   * Cleanup resources
   */
  destroy() {
    this.stop();
    this._onTranscript = null;
    this._onError = null;
  }

  /**
   * Reset error state and retry
   * Call this when user wants to retry after network errors
   */
  reset() {
    this._networkErrorCount = 0;
    this._manualStop = false;
    if (this._restartTimeout) {
      clearTimeout(this._restartTimeout);
      this._restartTimeout = null;
    }
    this._restartScheduledByError = false;
  }

  /**
   * Check if service has stopped due to errors
   */
  get hasNetworkError() {
    return this._networkErrorCount >= this._maxNetworkRetries;
  }
}

// Singleton instance
let instance = null;

export function getSpeechRecognitionService() {
  if (!instance) {
    instance = new SpeechRecognitionService();
  }
  return instance;
}

export default SpeechRecognitionService;
