/**
 * CaptionDisplay - Shows live captions overlay
 *
 * Displays captions from all peers with speaker identification.
 * Shows one caption per speaker (most recent), auto-expires old captions.
 */

'use client';

import { useState, useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { cn } from '@/lib/utils';

/**
 * Single caption entry with animation
 */
const CaptionEntry = memo(function CaptionEntry({
  displayName,
  text,
  translatedText,
  isLocal,
  isFinal,
  showTranslation,
  isExpiring,
}) {
  return (
    <div
      className={cn(
        'flex items-start gap-2 px-4 py-2 rounded-xl backdrop-blur-md transition-all duration-300',
        'bg-black/75 text-white shadow-lg max-w-full',
        isExpiring && 'opacity-0 translate-y-2',
        !isFinal && 'border-l-2 border-blue-400',
      )}
    >
      <span
        className={cn(
          'text-xs font-semibold whitespace-nowrap shrink-0',
          isLocal ? 'text-blue-400' : 'text-emerald-400',
        )}
      >
        {isLocal ? 'You' : displayName}:
      </span>
      <div className="flex flex-col gap-0.5 min-w-0">
        <span className="text-sm leading-relaxed break-words">{text}</span>
        {showTranslation && translatedText && translatedText !== text && (
          <span className="text-xs leading-relaxed text-blue-300 italic break-words">
            → {translatedText}
          </span>
        )}
      </div>
    </div>
  );
});

// Caption expiry time in milliseconds
const CAPTION_EXPIRY = 8000;

/**
 * @param {Object} props
 * @param {Array} props.captions - Array of caption objects
 * @param {boolean} props.enabled - Whether captions are visible
 * @param {boolean} props.showTranslation - Whether to show translations
 * @param {Function} props.translateText - Function to translate text
 * @param {string} props.translateLanguage - Target translation language
 */
export default function CaptionDisplay({
  captions = [],
  enabled = false,
  showTranslation = false,
  translateText,
  translateLanguage,
}) {
  const [translatedCaptions, setTranslatedCaptions] = useState(new Map());
  const [expiringIds, setExpiringIds] = useState(new Set());
  const expireTimersRef = useRef(new Map());

  // Get unique captions per peer (most recent only)
  const uniqueCaptions = useMemo(() => {
    if (!enabled || captions.length === 0) {
      console.log("[CaptionDisplay] Not showing captions - enabled:", enabled, "count:", captions.length);
      return [];
    }

    console.log("[CaptionDisplay] Processing captions, count:", captions.length);

    const now = Date.now();
    const byPeer = new Map();

    // Group by peer, keeping most recent
    for (const caption of captions) {
      const existing = byPeer.get(caption.peerId);
      if (!existing || caption.timestamp > existing.timestamp) {
        byPeer.set(caption.peerId, caption);
      }
    }

    // Filter expired and sort by timestamp
    const result = Array.from(byPeer.values())
      .filter((c) => now - c.timestamp < CAPTION_EXPIRY + 500)
      .sort((a, b) => a.timestamp - b.timestamp);

    console.log("[CaptionDisplay] Unique captions to display:", result.length, result);
    return result;
  }, [captions, enabled]);

  // Set up expiry timers for each caption
  useEffect(() => {
    const timers = expireTimersRef.current;

    for (const caption of uniqueCaptions) {
      const captionId = caption.id;
      const age = Date.now() - caption.timestamp;
      const timeUntilExpire = Math.max(0, CAPTION_EXPIRY - age);

      // Skip if already has a timer
      if (timers.has(captionId)) continue;

      // Set expire timer
      const timerId = setTimeout(() => {
        setExpiringIds((prev) => new Set([...prev, captionId]));

        // Remove after animation
        setTimeout(() => {
          setExpiringIds((prev) => {
            const next = new Set(prev);
            next.delete(captionId);
            return next;
          });
        }, 300);

        timers.delete(captionId);
      }, timeUntilExpire);

      timers.set(captionId, timerId);
    }

    // Cleanup timers for removed captions
    const currentIds = new Set(uniqueCaptions.map((c) => c.id));
    for (const [id, timerId] of timers.entries()) {
      if (!currentIds.has(id)) {
        clearTimeout(timerId);
        timers.delete(id);
      }
    }

    return () => {
      // Don't clear all timers on re-render, only on unmount
    };
  }, [uniqueCaptions]);

  // Cleanup all timers on unmount
  useEffect(() => {
    const timers = expireTimersRef.current;
    return () => {
      for (const timerId of timers.values()) {
        clearTimeout(timerId);
      }
      timers.clear();
    };
  }, []);

  // Translate captions
  const handleTranslate = useCallback(
    async (caption) => {
      if (!showTranslation || !translateText) return caption.text;

      const cacheKey = `${caption.text}:${translateLanguage}`;
      if (translatedCaptions.has(cacheKey)) {
        return translatedCaptions.get(cacheKey);
      }

      const sourceLang = caption.language?.split('-')[0] || 'en';
      if (sourceLang === translateLanguage) return caption.text;

      try {
        const translated = await translateText(caption.text, caption.language);
        setTranslatedCaptions((prev) => {
          const next = new Map(prev);
          next.set(cacheKey, translated);
          // Limit cache size
          if (next.size > 100) {
            const entries = Array.from(next.entries());
            return new Map(entries.slice(-50));
          }
          return next;
        });
        return translated;
      } catch (err) {
        return caption.text;
      }
    },
    [showTranslation, translateText, translateLanguage, translatedCaptions],
  );

  // Trigger translation for visible captions
  useEffect(() => {
    if (!showTranslation || !translateText) return;

    for (const caption of uniqueCaptions) {
      handleTranslate(caption);
    }
  }, [uniqueCaptions, showTranslation, translateText, handleTranslate]);

  // Filter out expired captions
  const visibleCaptions = useMemo(() => {
    return uniqueCaptions.filter((c) => !expiringIds.has(c.id));
  }, [uniqueCaptions, expiringIds]);

  if (!enabled || visibleCaptions.length === 0) {
    return null;
  }

  return (
    <div className="absolute bottom-24 left-0 right-0 z-40 px-4 pointer-events-none">
      <div className="max-w-3xl mx-auto flex flex-col gap-2 items-center">
        {visibleCaptions.map((caption) => {
          // Use translatedText from caption if available, otherwise use CaptionDisplay translation cache
          const cachedTranslation = translatedCaptions.get(`${caption.text}:${translateLanguage}`);
          const translatedText = caption.translatedText || cachedTranslation;

          return (
            <CaptionEntry
              key={caption.id}
              displayName={caption.displayName || caption.speakerName}
              text={caption.text}
              translatedText={translatedText}
              isLocal={caption.isLocal}
              isFinal={caption.isFinal}
              showTranslation={showTranslation}
              isExpiring={expiringIds.has(caption.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
