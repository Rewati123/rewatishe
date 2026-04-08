/**
 * HTML Content Component
 * Global component for safely rendering HTML content throughout the project
 */
"use client"

import React from 'react'
import { sanitizeHtml } from '@/lib/utils/html-utils'

/**
 * HtmlContent Component
 * Use this component anywhere you need to display HTML content safely
 */
export default function HtmlContent({ 
  content, 
  className = "", 
  as: Component = "div",
  ...props 
}) {
  if (!content) return null;

  const processedContent = sanitizeHtml(content);

  return (
    <Component 
      className={`${className} html-content`}
      dangerouslySetInnerHTML={{ __html: processedContent }}
      {...props}
    />
  );
}

/**
 * Inline HTML Content Component
 * For inline content like spans
 */
export function InlineHtmlContent({ content, className = "", ...props }) {
  return (
    <HtmlContent 
      content={content}
      className={className}
      as="span"
      {...props}
    />
  );
}