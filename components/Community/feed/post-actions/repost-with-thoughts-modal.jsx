"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Repeat2, X } from "lucide-react";
import { useRepostStore } from "@/stores/community/repost-store";
import useAuthStore from "@/stores/authStore";

export default function RepostWithThoughtsModal({ 
  isOpen, 
  onClose, 
  post, 
  author 
}) {
  const [comment, setComment] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { createRepostWithComment } = useRepostStore();
  const { user } = useAuthStore();

  const handleSubmit = async () => {
    if (!comment.trim()) {
      alert("Please add your thoughts before reposting");
      return;
    }

    setIsLoading(true);
    try {
      const result = await createRepostWithComment(post.id, comment);
      if (result.success) {
        onClose();
        setComment("");
        // Show success message or toast
        alert("Post reposted successfully!");
      } else {
        alert(result.error || "Failed to repost");
      }
    } catch (error) {
      console.error("Repost failed:", error);
      alert("Failed to repost. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setComment("");
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg w-full mx-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Repeat2 className="w-5 h-5" />
              Repost with your thoughts
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={handleClose}
              disabled={isLoading}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* User's thoughts input */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Avatar className="w-8 h-8">
                <AvatarImage src={user?.avatar_url} />
                <AvatarFallback>
                  {user?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <span className="font-medium text-sm">{user?.full_name}</span>
            </div>
            
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add your thoughts about this post..."
              className="min-h-[100px] resize-none"
              disabled={isLoading}
              maxLength={500}
            />
            
            <div className="text-right text-xs text-gray-500">
              {comment.length}/500
            </div>
          </div>

          {/* Original post preview */}
          <Card className="border-l-4 border-l-gray-300">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={author?.avatar_url || author?.avatar} />
                  <AvatarFallback>
                    {author?.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-sm">{author?.name}</span>
                    <span className="text-xs text-gray-500">•</span>
                    <span className="text-xs text-gray-500">{author?.headline}</span>
                  </div>
                  
                  <div className="text-sm text-gray-700 line-clamp-3">
                    {post?.content}
                  </div>
                  
                  {post?.image_url && (
                    <div className="mt-2">
                      <img 
                        src={post.image_url} 
                        alt="Post image" 
                        className="rounded-lg max-h-32 w-auto object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action buttons */}
          <div className="flex justify-end gap-2 pt-2">
            <Button 
              variant="outline" 
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={isLoading || !comment.trim()}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isLoading ? "Reposting..." : "Repost"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
