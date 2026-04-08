/**
 * ChatPanel – Meeting chat sidebar.
 *
 * Shows real-time messages and allows sending new ones.
 * Messages are relayed via WebSocket and persisted via API.
 */

'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { X, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ChatPanel({
  messages = [],
  onSendMessage,
  onClose,
  currentUserId,
}) {
  const [draft, setDraft] = useState('');
  const scrollRef = useRef(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      const el = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    }
  }, [messages.length]);

  const handleSend = () => {
    const text = draft.trim();
    if (!text) return;
    onSendMessage(text);
    setDraft('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full w-80 bg-white border-l border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-slate-900">In-call messages</h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="h-4 w-4 text-gray-400" />
        </Button>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 px-3" ref={scrollRef}>
        <div className="space-y-3 py-3">
          {messages.length === 0 && (
            <p className="text-center text-xs text-gray-500 py-8">
              No messages yet. Say hi!
            </p>
          )}

          {messages.map((msg, idx) => {
            const isMe = msg.peerId === currentUserId || msg.isLocal;
            const initials = msg.profile?.full_name
              ? msg.profile.full_name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : '?';

            return (
              <div
                key={`${msg.timestamp}-${idx}`}
                className={cn('flex gap-2', isMe && 'flex-row-reverse')}
              >
                <Avatar className="h-7 w-7 shrink-0">
                  <AvatarImage src={msg.profile?.avatar_url} />
                  <AvatarFallback className="text-[10px] bg-primary/20 text-primary">
                    {initials}
                  </AvatarFallback>
                </Avatar>

                <div className={cn('max-w-[200px]', isMe && 'text-right')}>
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[11px] font-medium text-gray-600 truncate">
                      {isMe ? 'You' : msg.profile?.full_name || 'Participant'}
                    </span>
                    <span className="text-[10px] text-gray-500">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'text-sm rounded-lg px-3 py-1.5 inline-block text-left break-words',
                      isMe
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-slate-900'
                    )}
                  >
                    {msg.message}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-3 border-t border-gray-200">
        <div className="flex gap-2">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Send a message..."
            className="bg-gray-50 border-gray-300 text-slate-900 placeholder:text-gray-400 text-sm"
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!draft.trim()}
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
