// components/community/PostReactions.jsx
'use client';

import { useState } from 'react';
import { Heart, MessageCircle, Share2 } from 'lucide-react';

export default function PostReactions({ 
  postId, 
  initialReactions = [], 
  allowComments = true, 
  allowReactions = true 
}) {
  const [reactions, setReactions] = useState(initialReactions);
  const [showComments, setShowComments] = useState(false);

  const likeCount = reactions.filter(r => r.reaction_type === 'like').length;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          text: 'Check out this post on SHEconomy',
          url: window.location.href,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback - copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  return (
    <div className="border-t pt-4">
      <div className="flex items-center gap-6">
        {allowReactions && (
          <button className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition">
            <Heart className="w-5 h-5" />
            <span>{likeCount}</span>
          </button>
        )}
        
        {allowComments && (
          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Comment</span>
          </button>
        )}
        
        <button 
          onClick={handleShare}
          className="flex items-center gap-2 text-gray-600 hover:text-green-500 transition"
        >
          <Share2 className="w-5 h-5" />
          <span>Share</span>
        </button>
      </div>
    </div>
  );
}