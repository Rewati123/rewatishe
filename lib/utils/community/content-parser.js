/**
 * Content Parser Utility
 * Handles HTML content parsing and sanitization for community posts
 */

/**
 * Check if content contains raw HTML tags that should be stripped
 * @param {string} content - Content to check
 * @returns {boolean} - True if contains HTML tags
 */
function containsRawHtml(content) {
  // Look for HTML tags that aren't already properly formatted
  const htmlTagPattern = /<(?!br\s*\/?>)[^>]+>/gi;
  return htmlTagPattern.test(content);
}

/**
 * Strip HTML tags and convert to plain text with proper formatting
 * @param {string} content - Content with HTML tags
 * @returns {string} - Plain text with line breaks
 */
function stripHtmlTags(content) {
  return content
    // Remove all HTML tags except br
    .replace(/<(?!br\s*\/?>)[^>]+>/gi, '')
    // Convert remaining br tags to line breaks
    .replace(/<br\s*\/?>/gi, '\n')
    // Clean up extra whitespace
    .replace(/\s+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();
}

/**
 * Parse and clean HTML content for safe rendering
 * @param {string} content - Raw HTML content
 * @returns {string} - Cleaned and formatted HTML
 */
export function parsePostContent(content) {
  if (!content) return '';
  
  // Return content as-is for SafeContentRenderer to handle
  // This prevents double-processing of HTML content
  return content.trim();
}

/**
 * Format plain text content with proper HTML structure
 * @param {string} plainText - Plain text content
 * @returns {string} - Formatted HTML
 */
function formatPlainTextContent(plainText) {
  if (!plainText) return '';
  
  return plainText
    // Convert line breaks to HTML breaks
    .replace(/\n/g, '<br />')
    
    // Add styling for special content
    .replace(/(✨[^\n<]+)/gi, '<div class="highlight-item">$1</div>')
    .replace(/(📌[^\n<]+)/gi, '<div class="info-item">$1</div>')
    .replace(/(📲[^\n<]+)/gi, '<div class="contact-item">$1</div>')
    .replace(/(🔗[^\n<]+)/gi, '<div class="link-item">$1</div>')
    
    // Format hashtags
    .replace(/#([a-zA-Z0-9_]+)/g, '<span class="hashtag">#$1</span>')
    
    // Format URLs
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline">$1</a>')
    
    // Clean up multiple consecutive <br> tags
    .replace(/(<br \/>\s*){3,}/gi, '<br /><br />')
    
    .trim();
}

/**
 * Extract hashtags from content
 * @param {string} content - Content to extract hashtags from
 * @returns {Array} - Array of hashtag strings
 */
export function extractHashtags(content) {
  if (!content) return [];
  
  const hashtagRegex = /#[\w]+/g;
  const matches = content.match(hashtagRegex);
  return matches ? [...new Set(matches)] : [];
}

/**
 * Extract links from content
 * @param {string} content - Content to extract links from
 * @returns {Array} - Array of link objects {url, text}
 */
export function extractLinks(content) {
  if (!content) return [];
  
  const linkRegex = /<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi;
  const links = [];
  let match;
  
  while ((match = linkRegex.exec(content)) !== null) {
    links.push({
      url: match[1],
      text: match[2]
    });
  }
  
  return links;
}

/**
 * Truncate HTML content while preserving tags
 * @param {string} content - HTML content to truncate
 * @param {number} maxLength - Maximum character length
 * @returns {string} - Truncated HTML content
 */
export function truncateHtmlContent(content, maxLength = 300) {
  if (!content || content.length <= maxLength) return content;
  
  // Remove HTML tags for length calculation
  const textContent = content.replace(/<[^>]*>/g, '');
  
  if (textContent.length <= maxLength) return content;
  
  // Find a good breaking point
  let truncated = content.substring(0, maxLength);
  const lastSpaceIndex = truncated.lastIndexOf(' ');
  const lastBreakIndex = truncated.lastIndexOf('<br>');
  
  // Use the last space or line break, whichever is later
  const breakPoint = Math.max(lastSpaceIndex, lastBreakIndex);
  
  if (breakPoint > maxLength * 0.7) {
    truncated = content.substring(0, breakPoint);
  }
  
  // Ensure we don't break HTML tags
  const openTags = [];
  const tagRegex = /<\/?([^>]+)>/g;
  let match;
  
  while ((match = tagRegex.exec(truncated)) !== null) {
    const tag = match[1].split(' ')[0].toLowerCase();
    if (match[0].startsWith('</')) {
      // Closing tag
      const index = openTags.lastIndexOf(tag);
      if (index !== -1) {
        openTags.splice(index, 1);
      }
    } else if (!match[0].endsWith('/>')) {
      // Opening tag (not self-closing)
      openTags.push(tag);
    }
  }
  
  // Close any remaining open tags
  for (let i = openTags.length - 1; i >= 0; i--) {
    const tag = openTags[i];
    if (!['br', 'img', 'hr', 'input'].includes(tag)) {
      truncated += `</${tag}>`;
    }
  }
  
  return truncated;
}