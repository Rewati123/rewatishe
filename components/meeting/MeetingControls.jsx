/**
 * MeetingControls – Bottom toolbar with meeting controls.
 *
 * Includes media controls, share/invite, chat, and participants toggles.
 */

'use client';

import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Hand,
  PhoneOff,
  MessageSquare,
  Users,
  Copy,
  UserPlus,
  Captions,
  Languages,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';

export default function MeetingControls({
  isMuted,
  isVideoOff,
  isScreenSharing,
  isHandRaised,
  onToggleMute,
  onToggleVideo,
  onStartScreenShare,
  onStopScreenShare,
  onToggleHandRaise,
  onLeave,
  onToggleChat,
  onToggleParticipants,
  showChat,
  showParticipants,
  meetingUrl,
  meetingCode,
  onInviteParticipants,
  // Caption props
  captionsEnabled = false,
  onToggleCaptions,
  isRecognitionSupported = true,
  translateEnabled = false,
  onToggleTranslation,
  speechLanguage = 'en-US',
  onChangeSpeechLanguage,
  translateLanguage = 'en',
  onChangeTranslateLanguage,
  speechLanguages = [],
  translateLanguages = [],
}) {
  const handleCopyCode = () => {
    if (meetingCode) {
      navigator.clipboard.writeText(meetingCode);
      toast.success('Meeting code copied!');
    }
  };

  return (
    <TooltipProvider>
      <div className="flex items-center justify-center gap-2 px-4 py-3 bg-white/90 backdrop-blur border-t border-slate-200">
        <div className="flex items-center gap-2 mr-auto">
          {meetingCode && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyCode}
              className="text-slate-500 hover:text-slate-900 gap-1.5"
            >
              <Copy className="h-3.5 w-3.5" />
              <span className="text-xs font-mono">{meetingCode}</span>
            </Button>
          )}
          {/* Invite participants button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onInviteParticipants}
            className="text-slate-500 hover:text-slate-900 gap-1.5"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span className="text-xs hidden sm:inline">Invite</span>
          </Button>
        </div>

        {/* Center group – media controls */}
        <div className="flex items-center gap-2">
          <ControlButton
            icon={isMuted ? MicOff : Mic}
            label={isMuted ? 'Unmute' : 'Mute'}
            onClick={onToggleMute}
            active={!isMuted}
            destructive={isMuted}
          />

          <ControlButton
            icon={isVideoOff ? VideoOff : Video}
            label={isVideoOff ? 'Turn on camera' : 'Turn off camera'}
            onClick={onToggleVideo}
            active={!isVideoOff}
            destructive={isVideoOff}
          />

          <ControlButton
            icon={isScreenSharing ? MonitorOff : MonitorUp}
            label={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            onClick={isScreenSharing ? onStopScreenShare : onStartScreenShare}
            active={isScreenSharing}
          />

          <ControlButton
            icon={Hand}
            label={isHandRaised ? 'Lower hand' : 'Raise hand'}
            onClick={() => onToggleHandRaise(!isHandRaised)}
            active={isHandRaised}
            className={isHandRaised ? 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200' : ''}
          />

          {/* Leave meeting */}
          <Button
            variant="destructive"
            size="icon"
            className="h-10 w-10 rounded-full ml-2"
            onClick={onLeave}
          >
            <PhoneOff className="h-5 w-5" />
          </Button>
        </div>

        {/* Right group – panels */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Caption controls */}
          {isRecognitionSupported && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'h-10 w-10 rounded-full transition-colors',
                    captionsEnabled
                      ? 'bg-blue-100 text-blue-600 border border-blue-200'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  )}
                >
                  <Captions className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Captions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onToggleCaptions}>
                  <Captions className="h-4 w-4 mr-2" />
                  {captionsEnabled ? 'Turn Off Captions' : 'Turn On Captions'}
                </DropdownMenuItem>

                {captionsEnabled && (
                  <>
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>
                        <Languages className="h-4 w-4 mr-2" />
                        Speech Language
                      </DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        {speechLanguages.map((lang) => (
                          <DropdownMenuItem
                            key={lang.code}
                            onClick={() => onChangeSpeechLanguage?.(lang.code)}
                            className={cn(
                              speechLanguage === lang.code && 'bg-slate-100'
                            )}
                          >
                            {lang.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>

                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-slate-500">
                      Translation
                    </DropdownMenuLabel>
                    <DropdownMenuItem onClick={onToggleTranslation}>
                      <Languages className="h-4 w-4 mr-2" />
                      {translateEnabled ? 'Disable Translation' : 'Enable Translation'}
                    </DropdownMenuItem>

                    {translateEnabled && (
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger>
                          <ChevronDown className="h-4 w-4 mr-2" />
                          Translate To
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent>
                          {translateLanguages.map((lang) => (
                            <DropdownMenuItem
                              key={lang.code}
                              onClick={() => onChangeTranslateLanguage?.(lang.code)}
                              className={cn(
                                translateLanguage === lang.code && 'bg-slate-100'
                              )}
                            >
                              {lang.label}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuSubContent>
                      </DropdownMenuSub>
                    )}
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <ControlButton
            icon={MessageSquare}
            label="Chat"
            onClick={onToggleChat}
            active={showChat}
          />

          <ControlButton
            icon={Users}
            label="Participants"
            onClick={onToggleParticipants}
            active={showParticipants}
          />
        </div>
      </div>
    </TooltipProvider>
  );
}

/** Reusable control button with tooltip */
function ControlButton({ icon: Icon, label, onClick, active, destructive, className }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClick}
          className={cn(
            'h-10 w-10 rounded-full transition-colors',
            active && !destructive && 'bg-slate-100 text-slate-900 border border-slate-200',
            destructive && 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-100',
            !active && !destructive && 'text-slate-500 hover:text-slate-900 hover:bg-slate-100',
            className
          )}
        >
          <Icon className="h-5 w-5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        <p>{label}</p>
      </TooltipContent>
    </Tooltip>
  );
}
