// Utility functions for handling mentions with names and usernames

/**
 * Parse text to extract mentions with both display names and usernames
 * Format: @[Display Name](username) - but user only sees @Display Name
 */
export function extractBetterMentions(text) {
  const mentions = [];
  
  // Match both basic @mentions and enhanced @[name](username) mentions
  const mentionRegex = /@(?:\[([^\]]+)\]\(([^)]+)\)|(\w+))/g;
  let match;
  
  while ((match = mentionRegex.exec(text)) !== null) {
    if (match[1] && match[2]) {
      // Enhanced format: @[Display Name](username)
      mentions.push({
        fullMatch: match[0],
        displayName: match[1],
        username: match[2],
        startIndex: match.index,
        endIndex: match.index + match[0].length
      });
    } else if (match[3]) {
      // Basic format: @username (treat as both display and username)
      mentions.push({
        fullMatch: match[0],
        displayName: match[3],
        username: match[3],
        startIndex: match.index,
        endIndex: match.index + match[0].length
      });
    }
  }
  
  return mentions;
}

/**
 * Create a mention with both display name and username
 */
export function createMention(displayName, username) {
  if (displayName === username) {
    return `@${username}`;
  }
  return `@[${displayName}](${username})`;
}

/**
 * Convert enhanced mention format to display-only format for user viewing
 */
export function mentionToDisplayText(text) {
  return text.replace(/@\[([^\]]+)\]\([^)]+\)/g, '@$1');
}

/**
 * Parse enhanced mentions for rendering links
 */
export function parseMentionsForLinks(text) {
  const parts = [];
  let lastIndex = 0;
  
  const mentionRegex = /@(?:\[([^\]]+)\]\(([^)]+)\)|(\w+))/g;
  let match;
  
  while ((match = mentionRegex.exec(text)) !== null) {
    // Add text before mention
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: text.slice(lastIndex, match.index)
      });
    }
    
    // Add mention
    if (match[1] && match[2]) {
      // Enhanced format: @[Display Name](username)
      parts.push({
        type: 'mention',
        displayName: match[1],
        username: match[2],
        fullMatch: match[0]
      });
    } else if (match[3]) {
      // Basic format: @username
      parts.push({
        type: 'mention',
        displayName: match[3],
        username: match[3],
        fullMatch: match[0]
      });
    }
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < text.length) {
    parts.push({
      type: 'text',
      content: text.slice(lastIndex)
    });
  }
  
  return parts;
}

/**
 * Get username from mention text (for profile linking)
 */
export function getUsernameFromMention(mentionText) {
  const enhancedMatch = mentionText.match(/@\[([^\]]+)\]\(([^)]+)\)/);
  if (enhancedMatch) {
    return enhancedMatch[2]; // username from @[name](username)
  }
  
  const basicMatch = mentionText.match(/@(\w+)/);
  if (basicMatch) {
    return basicMatch[1]; // username from @username
  }
  
  return null;
}