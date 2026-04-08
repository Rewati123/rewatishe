"use client";

import { useState } from "react";
import { Share2, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

/**
 * Share button with copy link, Twitter/X, LinkedIn, WhatsApp, Facebook.
 */
export default function BlogShareButton({ title, slug }) {
  const [copied, setCopied] = useState(false);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${baseUrl}/blogs/${slug}`;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const shareLinks = [
    {
      name: "Copy Link",
      icon: copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />,
      action: handleCopy,
    },
    {
      name: "Twitter / X",
      icon: <span className="text-sm">𝕏</span>,
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
    },
    {
      name: "LinkedIn",
      icon: <span className="text-sm">in</span>,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      name: "WhatsApp",
      icon: <span className="text-sm">💬</span>,
      href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    },
    {
      name: "Facebook",
      icon: <span className="text-sm">f</span>,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 rounded-full text-gray-500 hover:text-purple-600">
          <Share2 className="h-5 w-5" />
          <span className="text-sm font-medium">Share</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {shareLinks.map((item) =>
          item.action ? (
            <DropdownMenuItem key={item.name} onClick={item.action} className="gap-2 cursor-pointer">
              {item.icon}
              {item.name}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={item.name} asChild className="gap-2 cursor-pointer">
              <a href={item.href} target="_blank" rel="noopener noreferrer">
                {item.icon}
                {item.name}
              </a>
            </DropdownMenuItem>
          )
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
