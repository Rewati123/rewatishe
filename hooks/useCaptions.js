/**
 * useCaptions Hook
 *
 * Manages caption state including:
 * - Local speech recognition (what the current user says)
 * - Translation of captions to target language
 * - Caption display preferences
 *
 * Loosely coupled - translation failures don't affect caption display
 */

"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { getSpeechRecognitionService } from "@/lib/services/speech/SpeechRecognitionService";

// Supported languages for speech recognition
export const SPEECH_LANGUAGES = [
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "de-DE", label: "German" },
  { code: "hi-IN", label: "Hindi" },
  { code: "pt-BR", label: "Portuguese" },
  { code: "zh-CN", label: "Chinese (Simplified)" },
  { code: "ja-JP", label: "Japanese" },
  { code: "ko-KR", label: "Korean" },
  { code: "ar-SA", label: "Arabic" },
  { code: "ru-RU", label: "Russian" },
];

// Supported languages for translation
export const TRANSLATE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "hi", label: "Hindi" },
  { code: "pt", label: "Portuguese" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "ko", label: "Korean" },
  { code: "ar", label: "Arabic" },
  { code: "ru", label: "Russian" },
];

/**
 * @param {Object} opts
 * @param {Function} opts.onTranscript - Callback when user speaks: (text, isFinal, language) => void
 * @param {boolean} opts.canListen - Whether speech recognition is allowed to listen right now
 */
export default function useCaptions({ onTranscript, canListen = true }) {
  // Caption settings
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState("en-US");
  const [translateEnabled, setTranslateEnabled] = useState(false);
  const [translateLanguage, setTranslateLanguage] = useState("en");
  const [isTranslating, setIsTranslating] = useState(false);

  // Speech recognition support
  const [isRecognitionSupported, setIsRecognitionSupported] = useState(false);
  const [recognitionError, setRecognitionError] = useState(null);
  const [hasNetworkError, setHasNetworkError] = useState(false);

  // Translation cache to avoid re-translating same text
  const translationCache = useRef(new Map());

  // Speech recognition service
  const speechServiceRef = useRef(null);

  // Use ref for callback to allow dynamic updates
  const onTranscriptRef = useRef(onTranscript);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  // Initialize speech recognition service
  useEffect(() => {
    const service = getSpeechRecognitionService();
    speechServiceRef.current = service;
    setIsRecognitionSupported(service.isSupported);

    return () => {
      // Don't destroy singleton, just stop
      if (service.isListening) {
        service.stop();
      }
    };
  }, []);

  // Handle transcript from speech recognition
  const handleTranscript = useCallback(
    ({ text, isFinal, timestamp }) => {
      if (!text) return;

      // Extract base language code (e.g., 'en-US' -> 'en')
      const langCode = speechLanguage.split("-")[0];

      console.log(
        "[useCaptions] 🗣️ Transcript received:",
        text.substring(0, 40),
        `(final: ${isFinal}, lang: ${langCode})`,
      );

      // Call the callback to broadcast caption
      if (onTranscriptRef.current) {
        console.log("[useCaptions] 📞 Calling onTranscript callback...");
        onTranscriptRef.current(text, isFinal, langCode);
      } else {
        console.warn("[useCaptions] ⚠️ No onTranscript callback set!");
      }
    },
    [speechLanguage],
  );

  // Handle speech recognition errors
  const handleRecognitionError = useCallback((error) => {
    console.warn("[useCaptions] Recognition error:", error);
    setRecognitionError(error);

    // Check if it's a network error
    if (error?.includes?.("Network") || error?.includes?.("network")) {
      setHasNetworkError(true);
    }

    // Clear error after 5 seconds
    setTimeout(() => setRecognitionError(null), 5000);
  }, []);

  // Start/stop speech recognition when captions toggle
  useEffect(() => {
    const service = speechServiceRef.current;
    if (!service) return;

    // Set up callbacks
    service.onTranscript(handleTranscript);
    service.onError(handleRecognitionError);
    service.setLanguage(speechLanguage);

    if (canListen) {
      const started = service.start();
      if (!started) {
        setRecognitionError("Failed to start speech recognition");
      }
    } else {
      service.stop();
    }
  }, [
    captionsEnabled,
    canListen,
    speechLanguage,
    handleTranscript,
    handleRecognitionError,
  ]);

  /**
   * Toggle captions on/off
   */
  const toggleCaptions = useCallback(() => {
    setCaptionsEnabled((prev) => !prev);
    setRecognitionError(null);
    setHasNetworkError(false);

    // Reset speech service state
    const service = speechServiceRef.current;
    if (service) {
      service.reset();
    }
  }, []);

  /**
   * Retry speech recognition after network error
   */
  const retrySpeechRecognition = useCallback(() => {
    const service = speechServiceRef.current;
    if (!service) return;

    service.reset();
    setRecognitionError(null);
    setHasNetworkError(false);

    if (captionsEnabled) {
      service.start();
    }
  }, [captionsEnabled]);

  /**
   * Translate text to target language.
   * Only called for FINAL captions — never interim.
   * Returns original text if translation fails (loosely coupled).
   */
  const translateText = useCallback(
    async (text, sourceLanguage, isFinal = true) => {
      // Skip if translation not enabled
      if (!translateEnabled) return text;

      // ✅ FIX: Never translate interim captions — they fire on every word
      if (!isFinal) {
        console.log("[useCaptions] ⏭️ Skipping translation - interim caption");
        return text;
      }

      // Skip if same language
      const sourceLang = sourceLanguage?.split("-")[0] || "en";
      if (sourceLang === translateLanguage) return text;

      // Check cache
      const cacheKey = `${text}:${sourceLang}:${translateLanguage}`;
      if (translationCache.current.has(cacheKey)) {
        console.log(
          "[useCaptions] 💾 Cache hit for translation:",
          text.substring(0, 30),
        );
        return translationCache.current.get(cacheKey);
      }

      try {
        setIsTranslating(true);

        console.log(
          `[useCaptions] 🌐 Calling /api/translate | "${text.substring(0, 50)}" | ${sourceLang} → ${translateLanguage}`,
        );

        const startTime = Date.now();

        const response = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            sourceLanguage: sourceLang,
            targetLanguage: translateLanguage,
          }),
        });

        const elapsed = Date.now() - startTime;

        if (!response.ok) {
          console.warn(
            `[useCaptions] ❌ Translation API HTTP error: ${response.status} (${elapsed}ms)`,
          );
          return text; // Return original on failure
        }

        const data = await response.json();

        console.log(`[useCaptions] ✅ Translation response (${elapsed}ms):`, {
          original: text.substring(0, 50),
          translated: data.translatedText?.substring(0, 50),
          sourceLang: data.sourceLanguage,
          targetLang: data.targetLanguage,
          skipped: data.skipped ?? false,
          error: data.error ?? null,
        });

        const translatedText = data.translatedText || text;

        // Cache result
        translationCache.current.set(cacheKey, translatedText);

        // Limit cache size
        if (translationCache.current.size > 100) {
          const firstKey = translationCache.current.keys().next().value;
          translationCache.current.delete(firstKey);
        }

        return translatedText;
      } catch (err) {
        console.warn("[useCaptions] ❌ Translation fetch error:", err.message);
        return text; // Return original on failure
      } finally {
        setIsTranslating(false);
      }
    },
    [translateEnabled, translateLanguage],
  );

  /**
   * Set the speech recognition language
   */
  const changeSpeechLanguage = useCallback((lang) => {
    setSpeechLanguage(lang);
    const service = speechServiceRef.current;
    if (service) {
      service.setLanguage(lang);
    }
  }, []);

  /**
   * Set the target translation language
   */
  const changeTranslateLanguage = useCallback((lang) => {
    setTranslateLanguage(lang);
    // Clear cache when language changes
    translationCache.current.clear();
  }, []);

  /**
   * Toggle translation on/off
   */
  const toggleTranslation = useCallback(() => {
    setTranslateEnabled((prev) => !prev);
  }, []);

  return {
    // State
    captionsEnabled,
    isRecognitionSupported,
    recognitionError,
    hasNetworkError,
    speechLanguage,
    translateEnabled,
    translateLanguage,
    isTranslating,

    // Actions
    toggleCaptions,
    retrySpeechRecognition,
    changeSpeechLanguage,
    toggleTranslation,
    changeTranslateLanguage,
    translateText,

    // Constants
    speechLanguages: SPEECH_LANGUAGES,
    translateLanguages: TRANSLATE_LANGUAGES,
  };
}
