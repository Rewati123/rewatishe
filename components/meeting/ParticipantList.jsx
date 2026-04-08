/**
 * ParticipantList – Sidebar showing meeting participants.
 */

'use client';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { X, Mic, MicOff, Video, VideoOff, Hand, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ParticipantList({
  peers = [],
  localProfile,
  isLocalMuted,
  isLocalVideoOff,
  handRaises,
  hostId,
  onClose,
}) {
  const allParticipants = [
    { peerId: localProfile?.id, profile: localProfile, isLocal: true },
    ...peers,
  ].filter(p => p.peerId); // Filter out participants without a valid peerId

  return (
    <div className="flex flex-col h-full w-72 bg-white border-l border-gray-200">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <h3 className="text-sm font-semibold text-slate-900">
          Participants ({allParticipants.length})
        </h3>
        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onClose}>
          <X className="h-4 w-4 text-gray-400" />
        </Button>
      </div>

      {/* List */}
      <ScrollArea className="flex-1">
        <div className="py-2">
          {allParticipants.map((p) => {
            const profile = p.profile || {};
            const isHost = profile.id === hostId;
            const isHandRaised = handRaises?.has(p.peerId);

            const initials = profile.full_name
              ? profile.full_name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : '?';

            return (
              <div
                key={p.peerId || `participant-${profile.id || Math.random()}`}
                className="flex items-center gap-3 px-4 py-2 hover:bg-gray-100 transition-colors"
              >
                <div className="relative">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={profile.avatar_url} alt={profile.full_name} />
                    <AvatarFallback className="text-xs bg-primary/20 text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  {/* Online indicator */}
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm text-slate-900 truncate">
                      {profile.full_name || 'Unknown'}
                    </span>
                    {p.isLocal && (
                      <span className="text-[10px] text-gray-500">(You)</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {isHost && (
                      <Badge
                        variant="secondary"
                        className="h-4 px-1 text-[9px] bg-amber-100 text-amber-700 border-amber-300"
                      >
                        <Crown className="h-2.5 w-2.5 mr-0.5" />
                        Host
                      </Badge>
                    )}
                    {profile.username && (
                      <span className="text-[11px] text-gray-600 truncate">
                        @{profile.username}
                      </span>
                    )}
                  </div>
                </div>

                {/* Status icons */}
                <div className="flex items-center gap-1">
                  {isHandRaised && (
                    <Hand className="h-3.5 w-3.5 text-yellow-400" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
