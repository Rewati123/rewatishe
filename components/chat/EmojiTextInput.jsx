"use client";

import { useState, useRef, useEffect } from 'react';

const EMOJI_REGEX = /(\p{Emoji_Presentation}|\p{Emoji}\uFE0F)/gu;

export default function EmojiTextInput({ 
  value, 
  onChange, 
  placeholder, 
  onKeyPress,
  className 
}) {
  const [cursorPosition, setCursorPosition] = useState(0);
  const inputRef = useRef(null);

  // Ensure we always work with a string for rendering and input value
  const safeValue = value == null ? '' : String(value);

  useEffect(() => {
    if (inputRef.current) {
      // Ensure selection does not exceed current value length
      const pos = Math.min(cursorPosition, safeValue.length);
      try {
        inputRef.current.setSelectionRange(pos, pos);
      } catch (err) {
        // Some browsers may throw if input isn't focused — ignore safely
      }
    }
  }, [safeValue, cursorPosition]);

  const handleChange = (e) => {
    const newValue = e.target.value;
    const newCursorPosition = e.target.selectionStart;
    setCursorPosition(newCursorPosition);
    onChange(newValue);
  };

  const handleKeyPress = (e) => {
    if (onKeyPress) {
      onKeyPress(e);
    }
  };

  const renderTextWithEmojis = () => {
    if (!safeValue) return placeholder;

    // Avoid using RegExp.prototype.test on a global regex repeatedly because
    // it maintains state (lastIndex). Instead use the split results and match
    // against the emoji pattern by checking each part with a non-global regex.
    const parts = safeValue.split(EMOJI_REGEX);
    const detectEmoji = new RegExp(EMOJI_REGEX.source, EMOJI_REGEX.flags.replace('g', ''));
    return parts.map((part, index) => {
      if (detectEmoji.test(part)) {
        return (
          <span key={index} className="text-lg">
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="relative flex-1">
      {/* Invisible overlay for emoji rendering */}
      <div 
        className={`absolute inset-0 px-4 py-2 pointer-events-none whitespace-pre-wrap break-words ${
          !safeValue ? 'text-gray-400' : 'text-transparent'
        }`}
        style={{ 
          font: 'inherit',
          lineHeight: 'inherit',
          letterSpacing: 'inherit'
        }}
      >
        {renderTextWithEmojis()}
      </div>
      
      {/* Actual input */}
      <input
        ref={inputRef}
        type="text"
        value={safeValue}
        onChange={handleChange}
        onKeyPress={handleKeyPress}
        placeholder={placeholder}
        className={`${className} relative z-10 bg-transparent`}
        style={{
          caretColor: '#000'
        }}
      />
    </div>
  );
}