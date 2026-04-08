"use client";

import { useMemo } from "react";
import { stripHtml } from "@/lib/utils/cms-utils";
import DOMPurify from "dompurify";

/**
 * Renders blog post body content.
 * Supports markdown, html, and plain text formats.
 */
export default function BlogPostContent({ body, format = "html", className = "" }) {
  if (!body) return null;

  const renderedHtml = useMemo(() => {
    if (format === "plain") {
      // Plain text: convert newlines to <br>
      return body
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br />");
    }

    if (format === "markdown") {
      return markdownToHtml(body);
    }

    // HTML format — still process :::image-left and :::align-* blocks
    // because the markdown editor always inserts these custom block markers
    // regardless of the body_format field stored in the DB.
    return processCustomBlocks(body);
  }, [body, format]);

  // Sanitize HTML to prevent XSS
  // Allow align attribute (used by :::align-* blocks) and class on layout divs
  const sanitized = useMemo(() => {
    if (typeof window === "undefined") return renderedHtml;
    return DOMPurify.sanitize(renderedHtml, {
      ADD_TAGS: ["iframe"],
      ADD_ATTR: [
        "allow", "allowfullscreen", "frameborder", "scrolling", "loading",
        "align",   // kept for any legacy :::align-* blocks that still use the attribute
        "class",   // layout classes: cms-img-layout-left, cms-text-align-center etc.
      ],
    });
  }, [renderedHtml]);

  return (
    <div
      className={`prose prose-gray max-w-none 
        prose-headings:text-gray-800 prose-headings:font-bold
        prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl
        prose-p:text-gray-700 prose-p:leading-relaxed
        prose-a:text-purple-600 prose-a:no-underline hover:prose-a:underline
        prose-strong:text-gray-800
        prose-img:rounded-xl prose-img:shadow-md
        prose-blockquote:border-l-purple-500 prose-blockquote:bg-purple-50 
        prose-blockquote:rounded-r-lg prose-blockquote:py-1
        prose-code:bg-gray-100 prose-code:rounded prose-code:px-1
        prose-pre:bg-gray-900 prose-pre:rounded-xl
        prose-li:text-gray-700
        ${className}`}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  );
}

/**
 * Process :::image-left and :::align-* custom blocks.
 * Called for ALL body formats — these markers can appear in both
 * markdown and html-format posts since the editor always inserts them.
 * Handles both \n and \r\n (Windows-style) line endings.
 */
// Layout type → CSS class map (mirrors LAYOUT_CONFIGS in the editor)
const LAYOUT_CSS = {
  "image-left":   "cms-img-layout-left",
  "image-right":  "cms-img-layout-right",
  "image-center": "cms-img-layout-center",
};

function processCustomBlocks(html) {
  // All three image layout blocks: optional align= attribute, require \n before closing :::
  // This prevents the greedy regex from consuming :::align-* as a closing tag for an image block
  html = html.replace(/:::(image-left|image-right|image-center)(?:\s+align=(left|center|right|justify))?\r?\n([\s\S]*?)\n:::/gm, (_, type, textAlign, inner) => {
    const lines = inner.replace(/\r\n/g, "\n").trim().split("\n");
    const imgLine = lines[0] || "";
    const textContent = lines.slice(1).join("\n").trim();
    const imgHtml = imgLine.replace(
      /!\[([^\]]*)\]\(([^)]+)\)/,
      (__, alt, src) => `<img src="${src}" alt="${alt}" loading="lazy" class="layout-img" />`
    );
    const cssClass = LAYOUT_CSS[type] || "cms-img-layout-left";
    const alignClass = textAlign && textAlign !== "left" ? ` cms-text-align-${textAlign}` : "";
    return [
      `<div class="${cssClass} not-prose">`,
      `<div class="${cssClass}__image">${imgHtml}</div>`,
      `<div class="${cssClass}__content${alignClass}">${textContent.replace(/\n/g, "<br />")}</div>`,
      `</div>`,
    ].join("");
  });

  // Alignment blocks — require \n before closing ::: to avoid false matches
  html = html.replace(/:::align-(left|center|right|justify)\r?\n([\s\S]*?)\n:::/gm, (_, align, content) => {
    return `<div class="cms-text-align-${align}">${content.replace(/\r\n/g, "\n").trim().replace(/\n/g, "<br />")}</div>`;
  });

  return html;
}

/**
 * Basic markdown to HTML converter.
 * Supports: headings, bold, italic, links, images, code blocks, lists,
 * blockquotes, hr, :::align-* blocks, and :::image-left layout blocks.
 */
function markdownToHtml(md) {
  // Process custom layout blocks first (handles \r\n too)
  let html = processCustomBlocks(md);

  // Code blocks (before other processing)
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    return `<pre><code class="language-${lang}">${code
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</code></pre>`;
  });

  // Inline code
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  // Headings
  html = html.replace(/^######\s+(.*$)/gm, "<h6>$1</h6>");
  html = html.replace(/^#####\s+(.*$)/gm, "<h5>$1</h5>");
  html = html.replace(/^####\s+(.*$)/gm, "<h4>$1</h4>");
  html = html.replace(/^###\s+(.*$)/gm, "<h3>$1</h3>");
  html = html.replace(/^##\s+(.*$)/gm, "<h2>$1</h2>");
  html = html.replace(/^#\s+(.*$)/gm, "<h1>$1</h1>");

  // Bold + italic
  html = html.replace(/\*\*\*(.*?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");

  // Images
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" loading="lazy" />');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  // Blockquotes
  html = html.replace(/^>\s+(.*$)/gm, "<blockquote><p>$1</p></blockquote>");

  // Horizontal rules
  html = html.replace(/^---$/gm, "<hr />");

  // Unordered lists
  html = html.replace(/^[\*\-]\s+(.*$)/gm, "<li>$1</li>");
  html = html.replace(/(<li>.*<\/li>\n?)+/g, (match) => `<ul>${match}</ul>`);

  // Ordered lists
  html = html.replace(/^\d+\.\s+(.*$)/gm, "<li>$1</li>");

  // Paragraphs (double newlines)
  html = html
    .split(/\n\n+/)
    .map((block) => {
      block = block.trim();
      if (!block) return "";
      if (
        block.startsWith("<h") ||
        block.startsWith("<pre") ||
        block.startsWith("<ul") ||
        block.startsWith("<ol") ||
        block.startsWith("<blockquote") ||
        block.startsWith("<hr") ||
        block.startsWith("<li") ||
        block.startsWith("<div")
      ) {
        return block;
      }
      return `<p>${block.replace(/\n/g, "<br />")}</p>`;
    })
    .join("\n");

  return html;
}
