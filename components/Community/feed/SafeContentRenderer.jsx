/**
 * Safe Content Renderer
 * Safely renders post content without exposing XSS vulnerabilities
 */
"use client"

import React from 'react'
import { sanitizeHtml, decodeHtmlEntities } from '@/lib/utils/html-utils'

/**
 * SafeContentRenderer Component
 * Renders content safely by parsing HTML strings and creating React elements
 */
export default function SafeContentRenderer({ content, className = "" }) {
  if (!content) return null;

  // First decode any HTML entities, then sanitize
  let processedContent = content;

  // Check if content contains HTML entities and decode them
  if (processedContent.includes('&amp;') || processedContent.includes('&lt;') || processedContent.includes('&gt;') || processedContent.includes('&quot;')) {
    processedContent = decodeHtmlEntities(processedContent);
  }

  // Then sanitize for safety
  processedContent = sanitizeHtml(processedContent);

  return (
    <div
      className={`${className} post-content`}
      dangerouslySetInnerHTML={{ __html: processedContent }}
    />
  );
}
