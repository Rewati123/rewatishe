"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Share2, 
  Copy, 
  Facebook, 
  Twitter, 
  Linkedin, 
  MessageCircle,
  Mail,
  QrCode,
  X 
} from "lucide-react";
import { buildUrl } from "@/lib/utils/url-utils";

export default function EnhancedShareModal({ 
  isOpen, 
  onClose, 
  post, 
  author 
}) {
  const [copied, setCopied] = useState(false);
  
  const postUrl = buildUrl(`/community/post/${post.id}`);
  const shareTitle = `Post by ${author?.name || 'User'}`;
  const shareText = (post?.content || '').slice(0, 120) + (post?.content?.length > 120 ? '...' : '');
  
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = postUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareToLinkedIn = () => {
    const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToTwitter = () => {
    const text = `${shareTitle}\n\n${shareText}`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`;
    window.open(url, '_blank', 'width=600,height=400');
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent(shareTitle);
    const body = encodeURIComponent(`${shareText}\n\nCheck out this post: ${postUrl}`);
    const mailtoUrl = `mailto:?subject=${subject}&body=${body}`;

    // Create a temporary link and click it to open email client
    const link = document.createElement('a');
    link.href = mailtoUrl;
    link.click();
  };

  const shareViaNativeAPI = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: postUrl,
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    }
  };

  const shareOptions = [
    {
      icon: Copy,
      label: copied ? "Link copied!" : "Copy link",
      action: copyLink,
      color: "text-gray-600",
      bgColor: copied ? "bg-green-50" : "bg-gray-50",
    },
    {
      icon: Linkedin,
      label: "Share on Twitter", 
      action: shareToTwitter,
      color: "text-blue-700",
      bgColor: "bg-blue-50",
    },
    {
      icon: Twitter,
      label: "Share on Twitter",
      action: shareToTwitter,
      color: "text-sky-600",
      bgColor: "bg-sky-50",
    },
    {
      icon: Facebook,
      label: "Share on Facebook",
      action: shareToFacebook,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      icon: Mail,
      label: "Share via email",
      action: shareViaEmail,
      color: "text-gray-600",
      bgColor: "bg-gray-50",
    },
  ];

  // Add native share option if available
  if (navigator.share) {
    shareOptions.unshift({
      icon: Share2,
      label: "Share via...",
      action: shareViaNativeAPI,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    });
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-full mx-auto md:max-w-md h-screen md:h-auto md:rounded-lg rounded-none">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Share this post
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Link preview */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-1">Link to share</div>
            <div className="flex items-center gap-2">
              <Input 
                value={postUrl} 
                readOnly 
                className="text-xs bg-white"
              />
              <Button 
                size="sm" 
                variant="outline" 
                onClick={copyLink}
                className={copied ? "text-green-600" : ""}
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Share options */}
          <div className="space-y-2">
            {shareOptions.map((option, index) => (
              <button
                key={index}
                onClick={option.action}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition-colors hover:bg-opacity-80 ${option.bgColor}`}
              >
                <div className={`p-2 rounded-lg bg-white shadow-sm ${option.color}`}>
                  <option.icon className="w-5 h-5" />
                </div>
                <span className="font-medium text-gray-900">{option.label}</span>
              </button>
            ))}
          </div>

          {/* Post preview */}
          <div className="border-t pt-4">
            <div className="text-xs text-gray-600 mb-2">Preview</div>
            <div className="bg-gray-50 rounded-lg p-3">
              <div className="font-medium text-sm">{shareTitle}</div>
              <div className="text-sm text-gray-600 mt-1">{shareText}</div>
              {post?.image_url && (
                <div className="mt-2">
                  <img 
                    src={post.image_url} 
                    alt="Post preview" 
                    className="rounded max-h-20 w-auto object-cover"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
