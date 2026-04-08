"use client";

import { useRef, useState, useCallback, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Bold, Italic, Strikethrough, List, ListOrdered, Link2, Image,
  Heading1, Heading2, Heading3, Quote, Code, Eye, PenLine, Columns2,
  AlignLeft, AlignCenter, AlignRight, AlignJustify, LayoutTemplate,
  Pencil, Trash2, ChevronDown,
} from "lucide-react";

// ── markdown helpers ──────────────────────────────────────────────────────────

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseMarkdownInline(text) {
  let html = text;
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/~~(.+?)~~/g, "<del>$1</del>");
  html = html.replace(/\n/g, "<br />");
  return html;
}

// Layout type configs ─────────────────────────────────────────────────────────
const LAYOUT_CONFIGS = {
  "image-left":   { label: "Image Left",   cssClass: "cms-img-layout-left",   textSide: "right" },
  "image-right":  { label: "Image Right",  cssClass: "cms-img-layout-right",  textSide: "left"  },
  "image-center": { label: "Image Center", cssClass: "cms-img-layout-center", textSide: "below" },
};

const IMAGE_LAYOUT_TYPES = Object.keys(LAYOUT_CONFIGS);

// Regex that matches all image layout block types (optional align= attr, require \n before closing :::)
const IMAGE_BLOCK_RE = () => /:::(image-left|image-right|image-center)(?:\s+align=(left|center|right|justify))?\r?\n([\s\S]*?)\n:::/gm;

function parseMarkdown(md) {
  if (!md) return "";
  const blocks = {};
  let blockIdx = 0;
  const placeholder = (html) => {
    const key = `\x00BLOCK_${blockIdx++}\x00`;
    blocks[key] = html;
    return key;
  };

  // Image layout blocks (all 3 types) — capture groups: type(1), textAlign(2, optional), inner(3)
  let preprocessed = md.replace(IMAGE_BLOCK_RE(), (_, type, textAlign, inner) => {
    const align = textAlign || "left";
    const lines = inner.trim().split("\n");
    const imgLine = lines[0] || "";
    const textContent = lines.slice(1).join("\n").trim();
    const imgMatch = imgLine.match(/!\[([^\]]*)\]\(([^)]+)\)/);
    const imgTag = imgMatch
      ? `<img src="${imgMatch[2]}" alt="${escapeHtml(imgMatch[1])}" class="layout-img" />`
      : escapeHtml(imgLine);
    const parsedText = parseMarkdownInline(escapeHtml(textContent));
    const cfg = LAYOUT_CONFIGS[type];
    const alignClass = align !== "left" ? ` cms-text-align-${align}` : "";
    return placeholder(
      `<div class="${cfg.cssClass} not-prose"><div class="${cfg.cssClass}__image">${imgTag}</div><div class="${cfg.cssClass}__content${alignClass}">${parsedText}</div></div>`
    );
  });

  // Alignment blocks — fix \r?\n + require \n before closing ::: to avoid false matches
  preprocessed = preprocessed.replace(
    /:::align-(left|center|right|justify)\r?\n([\s\S]*?)\n:::/gm,
    (_, align, content) => {
      const inner = parseMarkdownInline(escapeHtml(content.trim()));
      return placeholder(`<div class="cms-text-align-${align}">${inner}</div>`);
    }
  );

  let html = escapeHtml(preprocessed);
  Object.entries(blocks).forEach(([key, val]) => { html = html.replace(key, val); });
  html = html.replace(/```([^`]*?)```/gs, (_, code) => `<pre class="bg-muted rounded p-3 overflow-x-auto text-sm my-3"><code>${code.trim()}</code></pre>`);
  html = html.replace(/`([^`]+)`/g, `<code class="bg-muted px-1 rounded text-sm">$1</code>`);
  html = html.replace(/^### (.+)$/gm, `<h3 class="text-lg font-semibold mt-5 mb-2">$1</h3>`);
  html = html.replace(/^## (.+)$/gm, `<h2 class="text-xl font-bold mt-6 mb-2">$1</h2>`);
  html = html.replace(/^# (.+)$/gm, `<h1 class="text-2xl font-bold mt-6 mb-3">$1</h1>`);
  html = html.replace(/^&gt; (.+)$/gm, `<blockquote class="border-l-4 border-border pl-4 text-muted-foreground italic my-3">$1</blockquote>`);
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
  html = html.replace(/~~(.+?)~~/g, "<del>$1</del>");
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, `<img src="$2" alt="$1" class="max-w-full rounded my-3" />`);
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, `<a href="$2" class="text-primary underline" target="_blank" rel="noopener">$1</a>`);
  html = html.replace(/^---$/gm, `<hr class="my-6 border-border" />`);
  html = html.replace(/((?:^- .+\n?)+)/gm, (block) => {
    const items = block.trim().split("\n").map((l) => `<li>${l.replace(/^- /, "")}</li>`).join("");
    return `<ul class="list-disc list-inside my-3 space-y-1">${items}</ul>`;
  });
  html = html.replace(/((?:^\d+\. .+\n?)+)/gm, (block) => {
    const items = block.trim().split("\n").map((l) => `<li>${l.replace(/^\d+\. /, "")}</li>`).join("");
    return `<ol class="list-decimal list-inside my-3 space-y-1">${items}</ol>`;
  });
  html = html.replace(/\n{2,}/g, "</p><p>");
  html = `<p>${html}</p>`;
  html = html.replace(/([^>])\n([^<])/g, "$1<br />$2");
  return html;
}

// ── Segment parser & serializer ───────────────────────────────────────────────

function parseSegments(value) {
  const segments = [];
  const blockRe = /:::(image-left|image-right|image-center)(?:\s+align=(left|center|right|justify))?\r?\n([\s\S]*?)\n:::|:::align-(left|center|right|justify)\r?\n([\s\S]*?)\n:::/gm;
  let lastIndex = 0;
  let match;
  while ((match = blockRe.exec(value)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: value.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith(":::image-")) {
      const layoutType = match[1]; // "image-left" | "image-right" | "image-center"
      const textAlign = match[2] || "left";
      const inner = match[3].trim();
      const lines = inner.split("\n");
      const imgLine = lines[0] || "";
      const text = lines.slice(1).join("\n").trim();
      const imgMatch = imgLine.match(/!\[([^\]]*)\]\(([^)]+)\)/);
      segments.push({
        type: layoutType,
        imgUrl: imgMatch ? imgMatch[2] : "",
        imgAlt: imgMatch ? imgMatch[1] : "",
        text,
        textAlign,
      });
    } else {
      segments.push({ type: "align", align: match[4], text: match[5].trim() });
    }
    lastIndex = match.index + raw.length;
  }
  if (lastIndex < value.length) {
    segments.push({ type: "text", content: value.slice(lastIndex) });
  }
  if (segments.length === 0) {
    segments.push({ type: "text", content: value });
  }
  return segments;
}

function segmentsToValue(segments) {
  return segments.map((seg) => {
    if (seg.type === "text") return seg.content;
    if (IMAGE_LAYOUT_TYPES.includes(seg.type)) {
      const alignSuffix = seg.textAlign && seg.textAlign !== "left" ? ` align=${seg.textAlign}` : "";
      return `:::${seg.type}${alignSuffix}\n![${seg.imgAlt}](${seg.imgUrl})\n${seg.text}\n:::`;
    }
    if (seg.type === "align")
      return `:::align-${seg.align}\n${seg.text}\n:::`;
    return "";
  }).join("");
}

// ── Layout diagram SVGs (tiny visual picker icons) ────────────────────────────

function DiagImageLeft() {
  return (
    <svg viewBox="0 0 44 28" width="44" height="28" className="block">
      <rect x="1" y="1" width="17" height="26" rx="2" fill="currentColor" opacity="0.35" />
      <rect x="22" y="4"  width="21" height="3" rx="1" fill="currentColor" opacity="0.6" />
      <rect x="22" y="10" width="18" height="3" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="22" y="16" width="20" height="3" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="22" y="22" width="15" height="3" rx="1" fill="currentColor" opacity="0.3" />
    </svg>
  );
}
function DiagImageRight() {
  return (
    <svg viewBox="0 0 44 28" width="44" height="28" className="block">
      <rect x="1"  y="4"  width="21" height="3" rx="1" fill="currentColor" opacity="0.6" />
      <rect x="1"  y="10" width="18" height="3" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="1"  y="16" width="20" height="3" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="1"  y="22" width="15" height="3" rx="1" fill="currentColor" opacity="0.3" />
      <rect x="26" y="1" width="17" height="26" rx="2" fill="currentColor" opacity="0.35" />
    </svg>
  );
}
function DiagImageCenter() {
  return (
    <svg viewBox="0 0 44 28" width="44" height="28" className="block">
      <rect x="1"  y="1"  width="42" height="16" rx="2" fill="currentColor" opacity="0.35" />
      <rect x="1"  y="21" width="42" height="3"  rx="1" fill="currentColor" opacity="0.6" />
      <rect x="5"  y="26" width="34" height="2"  rx="1" fill="currentColor" opacity="0.3" />
    </svg>
  );
}

const LAYOUT_OPTIONS = [
  { type: "image-left",   label: "Image Left",   desc: "Image left · Text right",       Diag: DiagImageLeft   },
  { type: "image-right",  label: "Image Right",  desc: "Text left · Image right",       Diag: DiagImageRight  },
  { type: "image-center", label: "Image Center", desc: "Full-width image · Text below", Diag: DiagImageCenter },
];

// ── Layout picker popover ─────────────────────────────────────────────────────

function LayoutPicker({ onPickLayoutImage, onInsert, onClose }) {
  return (
    <div className="flex gap-1 p-1.5 bg-popover border border-border rounded-xl shadow-xl z-40">
      {LAYOUT_OPTIONS.map(({ type, label, desc, Diag }) => (
        <button
          key={type}
          type="button"
          title={desc}
          onMouseDown={(e) => {
            e.preventDefault();
            const doInsert = (url, alt) =>
              onInsert(
                `:::${type}\n![${alt || "image"}](${url || ""})\nAdd your text here.\n:::`,
                ""
              );
            if (onPickLayoutImage) {
              onPickLayoutImage((url, alt) => { doInsert(url, alt); onClose(); });
            } else {
              doInsert("", ""); onClose();
            }
          }}
          className="flex flex-col items-center gap-1.5 px-3 py-2 rounded-lg hover:bg-muted transition-colors group min-w-[70px]"
        >
          <span className="text-muted-foreground group-hover:text-foreground transition-colors">
            <Diag />
          </span>
          <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-foreground leading-none whitespace-nowrap">
            {label}
          </span>
        </button>
      ))}
    </div>
  );
}

// ── Image layout card in the write pane ───────────────────────────────────────

function ImageLayoutCard({ seg, idx, updateSegment, removeSegment, focusTA, onPickLayoutImage, onSelectionChange }) {
  const cfg = LAYOUT_CONFIGS[seg.type];
  const isCenter = seg.type === "image-center";

  const imgBlock = (
    <div className={isCenter ? "w-full space-y-1.5" : "flex-none w-2/5 space-y-1.5"}>
      {seg.imgUrl ? (
        <div className="relative group rounded-lg overflow-hidden border border-border">
          <img
            src={seg.imgUrl}
            alt={seg.imgAlt}
            className={`w-full object-cover block ${isCenter ? "max-h-64" : "max-h-48"}`}
          />
          {onPickLayoutImage && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onPickLayoutImage((url, alt) => updateSegment(idx, { imgUrl: url, imgAlt: alt || seg.imgAlt }));
              }}
              className="absolute inset-0 bg-black/55 text-white text-xs font-medium opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 transition-opacity"
            >
              <Pencil className="h-3.5 w-3.5" /> Change Image
            </button>
          )}
        </div>
      ) : (
        <button
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
            onPickLayoutImage && onPickLayoutImage((url, alt) => updateSegment(idx, { imgUrl: url, imgAlt: alt || "" }));
          }}
          className="w-full h-36 border-2 border-dashed border-muted-foreground/40 rounded-lg flex flex-col items-center justify-center text-muted-foreground hover:border-primary/60 hover:text-primary/80 transition-colors gap-1.5"
        >
          <Image className="h-6 w-6" />
          <span className="text-xs font-medium">Click to select image</span>
        </button>
      )}
      <input
        type="text"
        value={seg.imgAlt}
        onChange={(e) => updateSegment(idx, { imgAlt: e.target.value })}
        placeholder="Image alt text..."
        className="w-full text-xs bg-background/80 border border-border rounded px-2 py-1 outline-none focus:border-primary/50 placeholder:text-muted-foreground/60"
      />
    </div>
  );

  const textPlaceholder =
    seg.type === "image-right"  ? "Write the text that appears on the LEFT side of the image..." :
    seg.type === "image-center" ? "Write the text that appears BELOW the image..."               :
                                  "Write the text that appears on the RIGHT side of the image...";

  const curAlign = seg.textAlign || "left";
  const textBlock = (
    <div className={isCenter ? "w-full" : "flex-1 min-w-0"}>
      {/* Text section header: label + alignment buttons */}
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs text-muted-foreground">
          {seg.type === "image-right" ? "Text (left side)" : seg.type === "image-center" ? "Text (below image)" : "Text (right side)"}
        </p>
        <div className="flex items-center gap-0.5" title="Text alignment">
          {[
            { v: "left",    I: AlignLeft    },
            { v: "center",  I: AlignCenter  },
            { v: "right",   I: AlignRight   },
            { v: "justify", I: AlignJustify },
          ].map(({ v, I }) => (
            <button
              key={v}
              type="button"
              title={`Align ${v}`}
              onMouseDown={(e) => { e.preventDefault(); updateSegment(idx, { textAlign: v }); }}
              className={`p-0.5 rounded transition-colors ${
                curAlign === v
                  ? "bg-primary/20 text-primary"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <I className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>
      <textarea
        ref={(el) => { if (el) el._setSegVal = (v) => updateSegment(idx, { text: v }); }}
        value={seg.text}
        onChange={(e) => updateSegment(idx, { text: e.target.value })}
        onFocus={(e) => focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v }))}
        onMouseUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v })); onSelectionChange(e); }}
        onKeyUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v })); onSelectionChange(e); }}
        placeholder={textPlaceholder}
        className="w-full resize-none bg-background border border-border rounded-lg p-2.5 text-sm font-mono outline-none focus:border-primary/50 placeholder:text-muted-foreground/60 leading-relaxed"
        rows={isCenter ? 4 : 7}
        style={{ textAlign: curAlign }}
        spellCheck
      />
    </div>
  );

  return (
    <div className="mx-4 my-3 border-2 border-dashed border-primary/40 rounded-xl overflow-hidden bg-primary/5">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-primary/10 border-b border-dashed border-primary/30">
        <span className="text-xs font-semibold text-primary/80 flex items-center gap-1.5">
          <LayoutTemplate className="h-3.5 w-3.5" /> {cfg.label} Layout
        </span>
        <button type="button" onClick={() => removeSegment(idx)} className="text-red-400 hover:text-red-600 transition-colors p-0.5 rounded">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {/* Body */}
      <div className={`p-3 gap-3 ${isCenter ? "flex flex-col" : "flex flex-row items-start"}`} style={seg.type === "image-right" ? { flexDirection: "row-reverse" } : {}}>
        {imgBlock}
        {textBlock}
      </div>
    </div>
  );
}

// ── Smart write pane ──────────────────────────────────────────────────────────

const ALIGN_LABELS = { left: "Left", center: "Center", right: "Right", justify: "Justify" };

function SmartWritePane({ value, onChange, placeholder, minRows, onPickLayoutImage, activeTextareaRef, onSelectionChange }) {
  const segments = useMemo(() => parseSegments(value), [value]);

  function updateSegment(idx, partial) {
    const next = segments.map((s, i) => (i === idx ? { ...s, ...partial } : s));
    onChange(segmentsToValue(next));
  }
  function removeSegment(idx) {
    const next = segments.filter((_, i) => i !== idx);
    onChange(segmentsToValue(next.length ? next : [{ type: "text", content: "" }]));
  }
  function focusTA(el, setVal) {
    if (!el) return;
    activeTextareaRef.current = el;
    el._setSegVal = setVal;
  }

  return (
    <div className="flex-1 bg-background overflow-y-auto" style={{ minHeight: `${minRows * 1.5}rem` }}>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return (
            <textarea
              key={`text-${idx}`}
              ref={(el) => {
                if (el) {
                  el._setSegVal = (v) => updateSegment(idx, { content: v });
                  if (idx === 0 && !activeTextareaRef.current) activeTextareaRef.current = el;
                }
              }}
              value={seg.content}
              onChange={(e) => updateSegment(idx, { content: e.target.value })}
              onFocus={(e) => focusTA(e.currentTarget, (v) => updateSegment(idx, { content: v }))}
              onMouseUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { content: v })); onSelectionChange(e); }}
              onKeyUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { content: v })); onSelectionChange(e); }}
              placeholder={idx === 0 ? placeholder : "Continue writing..."}
              className="w-full resize-none p-4 font-mono text-sm bg-background outline-none placeholder:text-muted-foreground leading-relaxed block"
              rows={Math.max(3, (seg.content.match(/\n/g) || []).length + 2)}
              spellCheck
            />
          );
        }

        if (IMAGE_LAYOUT_TYPES.includes(seg.type)) {
          return (
            <ImageLayoutCard
              key={`${seg.type}-${idx}`}
              seg={seg}
              idx={idx}
              updateSegment={updateSegment}
              removeSegment={removeSegment}
              focusTA={focusTA}
              onPickLayoutImage={onPickLayoutImage}
              onSelectionChange={onSelectionChange}
            />
          );
        }

        if (seg.type === "align") {
          return (
            <div key={`align-${idx}`} className="mx-4 my-3 border border-dashed border-muted-foreground/40 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-3 py-1 bg-muted/40 border-b border-dashed border-muted-foreground/30">
                <span className="text-xs text-muted-foreground font-medium">{ALIGN_LABELS[seg.align] || seg.align} alignment block</span>
                <button type="button" onClick={() => removeSegment(idx)} className="text-red-400 hover:text-red-600 transition-colors p-0.5 rounded">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <textarea
                ref={(el) => { if (el) el._setSegVal = (v) => updateSegment(idx, { text: v }); }}
                value={seg.text}
                onChange={(e) => updateSegment(idx, { text: e.target.value })}
                onFocus={(e) => focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v }))}
                onMouseUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v })); onSelectionChange(e); }}
                onKeyUp={(e) => { focusTA(e.currentTarget, (v) => updateSegment(idx, { text: v })); onSelectionChange(e); }}
                placeholder={`Text aligned ${seg.align}...`}
                className="w-full resize-none p-3 bg-transparent font-mono text-sm outline-none placeholder:text-muted-foreground/60 leading-relaxed"
                rows={Math.max(2, (seg.text.match(/\n/g) || []).length + 2)}
                style={{ textAlign: seg.align === "justify" ? "justify" : seg.align }}
                spellCheck
              />
            </div>
          );
        }
        return null;
      })}
    </div>
  );
}

// ── Toolbar helpers ───────────────────────────────────────────────────────────

function ToolbarBtn({ icon: Icon, title, onClick, active }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={`p-1.5 rounded hover:bg-muted transition-colors ${active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

// ── Toolbar ───────────────────────────────────────────────────────────────────

function Toolbar({ onInsert, onPickImage, onPickLayoutImage }) {
  const [showLayoutPicker, setShowLayoutPicker] = useState(false);
  const pickerWrapRef = useRef(null);

  // Close picker on outside click
  useEffect(() => {
    if (!showLayoutPicker) return;
    function handler(e) {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target)) {
        setShowLayoutPicker(false);
      }
    }
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [showLayoutPicker]);

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1 bg-muted/40">
      <ToolbarBtn icon={Heading1} title="Heading 1" onClick={() => onInsert("# ", "")} />
      <ToolbarBtn icon={Heading2} title="Heading 2" onClick={() => onInsert("## ", "")} />
      <ToolbarBtn icon={Heading3} title="Heading 3" onClick={() => onInsert("### ", "")} />
      <span className="w-px h-4 bg-border mx-1" />
      <ToolbarBtn icon={Bold} title="Bold" onClick={() => onInsert("**", "**")} />
      <ToolbarBtn icon={Italic} title="Italic" onClick={() => onInsert("*", "*")} />
      <ToolbarBtn icon={Strikethrough} title="Strikethrough" onClick={() => onInsert("~~", "~~")} />
      <span className="w-px h-4 bg-border mx-1" />
      <ToolbarBtn icon={List} title="Bullet list" onClick={() => onInsert("- ", "")} />
      <ToolbarBtn icon={ListOrdered} title="Numbered list" onClick={() => onInsert("1. ", "")} />
      <ToolbarBtn icon={Quote} title="Blockquote" onClick={() => onInsert("> ", "")} />
      <span className="w-px h-4 bg-border mx-1" />
      <ToolbarBtn icon={AlignLeft} title="Align Left" onClick={() => onInsert(":::align-left\n", "\n:::")} />
      <ToolbarBtn icon={AlignCenter} title="Align Center" onClick={() => onInsert(":::align-center\n", "\n:::")} />
      <ToolbarBtn icon={AlignRight} title="Align Right" onClick={() => onInsert(":::align-right\n", "\n:::")} />
      <ToolbarBtn icon={AlignJustify} title="Justify" onClick={() => onInsert(":::align-justify\n", "\n:::")} />
      <span className="w-px h-4 bg-border mx-1" />

      {/* Layout picker */}
      <div className="relative" ref={pickerWrapRef}>
        <button
          type="button"
          title="Insert image + text layout block"
          onClick={() => setShowLayoutPicker((v) => !v)}
          className={`flex items-center gap-0.5 p-1.5 rounded hover:bg-muted transition-colors ${showLayoutPicker ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}
        >
          <LayoutTemplate className="h-4 w-4" />
          <ChevronDown className="h-3 w-3" />
        </button>
        {showLayoutPicker && (
          <div className="absolute top-full left-0 mt-1 z-[200]">
            <LayoutPicker
              onPickLayoutImage={onPickLayoutImage}
              onInsert={onInsert}
              onClose={() => setShowLayoutPicker(false)}
            />
          </div>
        )}
      </div>

      <span className="w-px h-4 bg-border mx-1" />
      <ToolbarBtn icon={Code} title="Inline code" onClick={() => onInsert("`", "`")} />
      <ToolbarBtn icon={Link2} title="Link" onClick={() => onInsert("[", "](url)")} />
      <ToolbarBtn
        icon={Image}
        title="Insert image from media library"
        onClick={() => {
          if (onPickImage) {
            onPickImage((url, alt) => onInsert(`![${alt || "image"}](${url})`, ""));
          } else {
            onInsert("![alt](", ")");
          }
        }}
      />
    </div>
  );
}

// ── Floating selection toolbar ────────────────────────────────────────────────

const FLOAT_BUTTONS = [
  { icon: Bold,          title: "Bold",    before: "**",               after: "**"   },
  { icon: Italic,        title: "Italic",  before: "*",                after: "*"    },
  { icon: Strikethrough, title: "Strike",  before: "~~",               after: "~~"   },
  { icon: AlignLeft,     title: "Left",    before: ":::align-left\n",  after: "\n:::" },
  { icon: AlignCenter,   title: "Center",  before: ":::align-center\n",after: "\n:::" },
  { icon: AlignRight,    title: "Right",   before: ":::align-right\n", after: "\n:::" },
  { icon: Heading1,      title: "H1",      before: "# ",               after: ""     },
  { icon: Heading2,      title: "H2",      before: "## ",              after: ""     },
  { icon: Heading3,      title: "H3",      before: "### ",             after: ""     },
  { icon: Quote,         title: "Quote",   before: "> ",               after: ""     },
  { icon: Code,          title: "Code",    before: "`",                after: "`"    },
  { icon: Link2,         title: "Link",    before: "[",                after: "](url)" },
];

// ── Main MarkdownEditor ───────────────────────────────────────────────────────

export default function MarkdownEditor({
  value = "",
  onChange,
  placeholder = "Write your content in Markdown...",
  minRows = 20,
  onPickImage,
  onPickLayoutImage,
}) {
  const [mode, setMode] = useState("split");
  const [floatingMenu, setFloatingMenu] = useState(null);
  const activeTextareaRef = useRef(null);
  const floatRef = useRef(null);

  const handleInsert = useCallback(
    (before, after) => {
      const ta = activeTextareaRef.current;
      if (!ta) { onChange(value + before + after); return; }
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const curVal = ta.value;
      const selected = curVal.slice(start, end);
      const newSegVal = curVal.slice(0, start) + before + selected + after + curVal.slice(end);
      if (typeof ta._setSegVal === "function") {
        ta._setSegVal(newSegVal);
      } else {
        onChange(value.slice(0, start) + before + selected + after + value.slice(end));
      }
      requestAnimationFrame(() => {
        ta.focus();
        const cursor = start + before.length + selected.length;
        ta.setSelectionRange(cursor, cursor);
      });
    },
    [value, onChange]
  );

  const handleSelectionChange = useCallback((e) => {
    const ta = e.currentTarget;
    const hasSelection = ta.selectionStart !== ta.selectionEnd;
    if (hasSelection) {
      const rect = ta.getBoundingClientRect();
      const rawX = e.clientX != null ? e.clientX : rect.left + rect.width / 2;
      const rawY = e.clientY != null ? e.clientY : rect.top;
      setFloatingMenu({
        x: Math.max(rect.left, Math.min(rawX - 140, rect.right - 284)),
        y: Math.max(8, rawY - 52),
      });
    } else {
      setFloatingMenu(null);
    }
  }, []);

  useEffect(() => {
    function onPointerDown(e) {
      if (floatRef.current && floatRef.current.contains(e.target)) return;
      setFloatingMenu(null);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <>
      {floatingMenu && (
        <div
          ref={floatRef}
          className="fixed z-50 bg-popover border border-border rounded-lg shadow-xl flex items-center flex-wrap gap-0.5 p-1.5 max-w-xs"
          style={{ left: floatingMenu.x, top: floatingMenu.y }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {FLOAT_BUTTONS.map(({ icon: Icon, title, before, after }) => (
            <button
              key={title}
              type="button"
              title={title}
              onClick={() => { handleInsert(before, after); setFloatingMenu(null); }}
              className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      )}

      <div className="border rounded-lg">
        <div className="sticky top-0 z-20 bg-background border-b rounded-t-lg">
          <div className="flex items-start justify-between">
            <Toolbar onInsert={handleInsert} onPickImage={onPickImage} onPickLayoutImage={onPickLayoutImage} />
            <div className="flex items-center gap-1 p-1 shrink-0 border-l">
              <Button type="button" variant={mode === "write" ? "secondary" : "ghost"} size="sm" className="h-7 px-2 text-xs" onClick={() => setMode("write")}>
                <PenLine className="h-3.5 w-3.5 mr-1" /> Write
              </Button>
              <Button type="button" variant={mode === "split" ? "secondary" : "ghost"} size="sm" className="h-7 px-2 text-xs" onClick={() => setMode("split")}>
                <Columns2 className="h-3.5 w-3.5 mr-1" /> Split
              </Button>
              <Button type="button" variant={mode === "preview" ? "secondary" : "ghost"} size="sm" className="h-7 px-2 text-xs" onClick={() => setMode("preview")}>
                <Eye className="h-3.5 w-3.5 mr-1" /> Preview
              </Button>
            </div>
          </div>
        </div>

        <div className={`flex ${mode === "split" ? "divide-x" : ""}`} style={{ minHeight: `${minRows * 1.5}rem` }}>
          {(mode === "write" || mode === "split") && (
            <SmartWritePane
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              minRows={minRows}
              onPickLayoutImage={onPickLayoutImage}
              activeTextareaRef={activeTextareaRef}
              onSelectionChange={handleSelectionChange}
            />
          )}
          {(mode === "preview" || mode === "split") && (
            <div
              className="flex-1 p-4 overflow-y-auto prose prose-sm max-w-none text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: parseMarkdown(value) }}
            />
          )}
        </div>
      </div>
    </>
  );
}