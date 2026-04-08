"use client"

import Link from 'next/link'
import { useMemo, useState, useEffect } from 'react'

export default function RichTextDisplay({ content, className = "" }) {
  const [nameToUsernameMap, setNameToUsernameMap] = useState({})
  
  if (!content) return null

  // Sanitize and parse HTML content
  const processedContent = useMemo(() => {
    let processedText = content;

    // Decode HTML entities
    processedText = processedText
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ');

    // Split content by HTML tags and text
    const parts = [];
    const htmlRegex = /(<br\s*\/?>|<a[^>]*>.*?<\/a>)/gi;
    
    let lastIndex = 0;
    let match;

    while ((match = htmlRegex.exec(processedText)) !== null) {
      // Add text before the match
      if (match.index > lastIndex) {
        const textContent = processedText.slice(lastIndex, match.index);
        if (textContent.trim()) {
          parts.push({
            type: 'text',
            content: textContent
          });
        }
      }

      // Process the HTML tag
      const tag = match[1];
      if (tag.toLowerCase().startsWith('<br')) {
        parts.push({
          type: 'br'
        });
      } else if (tag.toLowerCase().startsWith('<a')) {
        // Extract href and text from anchor tag
        const hrefMatch = tag.match(/href=["']([^"']+)["']/i);
        const textMatch = tag.match(/>([^<]+)</);
        
        if (hrefMatch && textMatch) {
          parts.push({
            type: 'link',
            href: hrefMatch[1],
            text: textMatch[1]
          });
        }
      }

      lastIndex = htmlRegex.lastIndex;
    }

    // Add remaining text
    if (lastIndex < processedText.length) {
      const remainingText = processedText.slice(lastIndex);
      if (remainingText.trim()) {
        parts.push({
          type: 'text',
          content: remainingText
        });
      }
    }

    return parts;
  }, [content]);

  // Extract mention names from content and resolve to usernames
  useEffect(() => {
    const extractMentionNames = (text) => {
      const mentionRegex = /@([\w\s]+?)(?=\s|$|[^\w\s])/g
      const names = []
      let match
      
      while ((match = mentionRegex.exec(text)) !== null) {
        const name = match[1].trim()
        if (name && !names.includes(name)) {
          names.push(name)
        }
      }
      
      return names
    }

    const resolveNames = async (names) => {
      if (names.length === 0) return
      
      try {
        const response = await fetch('/api/resolve-names', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ names })
        })
        
        const data = await response.json()
        setNameToUsernameMap(data.mappings || {})
      } catch (error) {
        console.error('Error resolving names:', error)
      }
    }

    const mentionNames = extractMentionNames(content)
    if (mentionNames.length > 0) {
      resolveNames(mentionNames)
    }
  }, [content])

  // Parse text content for mentions and hashtags
  const parseTextContent = (text) => {
    const parts = []
    let lastIndex = 0
    
    // Combined regex for mentions and hashtags  
    const regex = /@([\w\s]+?)(?=\s|$|[^\w\s])|#(\w+)/g
    let match
    
    while ((match = regex.exec(text)) !== null) {
      // Add text before the match
      if (match.index > lastIndex) {
        parts.push({
          type: 'plain',
          content: text.slice(lastIndex, match.index)
        })
      }
      
      // Add the match (mention or hashtag)
      if (match[1]) {
        // It's a mention (@name)
        const displayName = match[1].trim()
        const username = nameToUsernameMap[displayName] || displayName
        parts.push({
          type: 'mention',
          content: `@${displayName}`,
          displayName: displayName,
          username: username
        })
      } else if (match[2]) {
        // It's a hashtag (#tag)
        parts.push({
          type: 'hashtag',
          content: `#${match[2]}`,
          tag: match[2]
        })
      }
      
      lastIndex = regex.lastIndex
    }
    
    // Add remaining text
    if (lastIndex < text.length) {
      parts.push({
        type: 'plain',
        content: text.slice(lastIndex)
      })
    }
    
    return parts
  }

  return (
    <div className={className}>
      {processedContent.map((part, index) => {
        switch (part.type) {
          case 'br':
            return <br key={index} />
            
          case 'link':
            return (
              <a
                key={index}
                href={part.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800 underline font-medium"
              >
                {part.text}
              </a>
            )
            
          case 'text':
            // Further parse this text for mentions and hashtags
            const textParts = parseTextContent(part.content);
            return (
              <span key={index}>
                {textParts.map((textPart, textIndex) => {
                  switch (textPart.type) {
                    case 'mention':
                      return (
                        <Link
                          key={`${index}-${textIndex}`}
                          href={`/profile/${textPart.username}`}
                          className="text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                        >
                          {textPart.content}
                        </Link>
                      )
                    case 'hashtag':
                      return (
                        <Link
                          key={`${index}-${textIndex}`}
                          href={`/hashtag/${textPart.tag}`}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          {textPart.content}
                        </Link>
                      )
                    default:
                      return (
                        <span key={`${index}-${textIndex}`} className="whitespace-pre-wrap">
                          {textPart.content}
                        </span>
                      )
                  }
                })}
              </span>
            )
            
          default:
            return null
        }
      })}
    </div>
  )
}