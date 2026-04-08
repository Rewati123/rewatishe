"use client";

import { useState, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { generateSlug } from "@/lib/utils/cms-utils";

/**
 * TagsInput – type-to-search existing tags or create new ones.
 *
 * @param {{
 *   value: { id: string, name: string }[],
 *   onChange: (tags: { id: string, name: string }[]) => void,
 *   availableTags: { id: string, name: string, slug: string }[],
 *   placeholder?: string
 * }} props
 */
export default function TagsInput({
  value = [],
  onChange,
  availableTags = [],
  placeholder = "Add tags…",
}) {
  const [input, setInput] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef(null);

  const selectedIds = new Set(value.map((t) => t.id));

  const filtered = availableTags.filter(
    (t) =>
      !selectedIds.has(t.id) &&
      t.name.toLowerCase().includes(input.toLowerCase())
  );

  const add = (tag) => {
    onChange([...value, tag]);
    setInput("");
    inputRef.current?.focus();
  };

  const remove = (id) => onChange(value.filter((t) => t.id !== id));

  const createNew = () => {
    if (!input.trim()) return;
    // Temporary id with prefix "new:" — service will create real tag
    const tag = { id: `new:${generateSlug(input)}`, name: input.trim() };
    add(tag);
  };

  const handleKey = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (filtered.length > 0) {
        add(filtered[0]);
      } else if (input.trim()) {
        createNew();
      }
    }
    if (e.key === "Backspace" && !input && value.length > 0) {
      remove(value[value.length - 1].id);
    }
    if (e.key === "Escape") setOpen(false);
  };

  return (
    <div className="relative">
      <div
        className="flex flex-wrap gap-1.5 min-h-9 w-full border rounded-md px-3 py-1.5 bg-background cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <Badge
            key={tag.id}
            variant="secondary"
            className="flex items-center gap-1 h-6 text-xs"
          >
            {tag.name}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                remove(tag.id);
              }}
              className="ml-0.5 hover:text-destructive"
            >
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={handleKey}
          placeholder={value.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[80px] outline-none bg-transparent text-sm placeholder:text-muted-foreground"
        />
      </div>

      {/* Dropdown */}
      {open && (input || filtered.length > 0) && (
        <div className="absolute z-50 top-full mt-1 w-full bg-background border rounded-md shadow-md max-h-48 overflow-y-auto">
          {filtered.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
              onMouseDown={() => add(tag)}
            >
              {tag.name}
            </button>
          ))}
          {input.trim() &&
            !filtered.some(
              (t) => t.name.toLowerCase() === input.trim().toLowerCase()
            ) && (
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors text-primary"
                onMouseDown={createNew}
              >
                + Create &ldquo;{input.trim()}&rdquo;
              </button>
            )}
          {!input && filtered.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              All tags selected
            </p>
          )}
        </div>
      )}
    </div>
  );
}
