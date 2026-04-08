 "use client";

import { Phone, Video, PhoneIncoming, PhoneOutgoing, PhoneMissed } from 'lucide-react';

const formatCallDuration = (seconds) => {
  if (!seconds || seconds <= 0) return "00:00";

  if (seconds < 60) {
    return `00:${seconds.toString().padStart(2, "0")}`;
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes < 60) {
    return `${minutes.toString().padStart(2, "0")}:${remainingSeconds
      .toString()
      .padStart(2, "0")}`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}:${remainingMinutes
    .toString()
    .padStart(2, "0")}:${remainingSeconds.toString().padStart(2, "0")}`;
};

export default function CallMessageBubble({ message, isOwn }) {
  const { metadata } = message;
  const { subtype, duration, callType } = metadata || {};
  
  const getCallIcon = () => {
    if (subtype === 'missed') {
      return <PhoneMissed className="w-4 h-4 text-red-500" />;
    }
    
    if (callType === 'video') {
      return <Video className="w-4 h-4 text-green-500" />;
    }
    
    return isOwn ? (
      <PhoneOutgoing className="w-4 h-4 text-green-500" />
    ) : (
      <PhoneIncoming className="w-4 h-4 text-green-500" />
    );
  };

  const getCallText = () => {
    const callTypeText = callType === 'video' ? 'Video call' : 'Voice call';
    
    if (subtype === 'missed') {
      return `Missed ${callTypeText.toLowerCase()}`;
    }
    
    if (duration && duration > 0) {
      return `${callTypeText} • ${formatCallDuration(duration)}`;
    }
    
    return callTypeText;
  };

  const getCallColor = () => {
    if (subtype === 'missed') {
      return 'text-red-600';
    }
    return 'text-green-600';
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl ${
        isOwn 
          ? 'bg-blue-500 text-white' 
          : 'bg-white text-gray-900 border border-gray-200'
      }`}>
        <div className="flex items-center space-x-2">
          {getCallIcon()}
          <span className={`text-sm font-medium ${
            isOwn ? 'text-white' : getCallColor()
          }`}>
            {getCallText()}
          </span>
        </div>
        
        {/* Timestamp */}
        <div className={`text-xs mt-1 ${
          isOwn ? 'text-blue-100' : 'text-gray-500'
        }`}>
          {new Date(message.created_at).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </div>
      </div>
    </div>
  );
}
