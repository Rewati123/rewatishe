/**
 * PasscodeVerification – Passcode entry form for non-invited meeting participants
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Lock, Video, Loader2, ArrowLeft, AlertCircle } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

/**
 * @param {object} props
 * @param {object} props.meeting - Meeting data
 * @param {string} props.roomId - Meeting room ID
 * @param {object} props.profile - Current user profile
 * @param {string} [props.error] - Error message to display
 */
export default function PasscodeVerification({ meeting, roomId, profile, error }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setLoading(true);
    // Navigate to the same URL with passcode as query param
    router.push(`/co-work/${roomId}?passcode=${encodeURIComponent(passcode.trim().toUpperCase())}`);
  };

  const handleGoBack = () => {
    router.push('/co-work');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white border-gray-200">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
            <Lock className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-slate-900">Enter Meeting Passcode</CardTitle>
          <CardDescription className="text-gray-600">
            This meeting requires a passcode to join
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Meeting Info */}
          <div className="bg-gray-100 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Video className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 truncate">
                  {meeting?.title || 'Meeting'}
                </h3>
                {meeting?.host && (
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar className="h-4 w-4">
                      <AvatarImage src={meeting.host.avatar_url} />
                      <AvatarFallback className="text-[8px] bg-gray-300 text-slate-900">
                        {meeting.host.full_name?.[0]?.toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-gray-600">
                      Hosted by {meeting.host.full_name || meeting.host.username}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Logged in as */}
          {profile && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-gray-600">Joining as:</span>
              <div className="flex items-center gap-2">
                <Avatar className="h-6 w-6">
                  <AvatarImage src={profile.avatar_url} />
                  <AvatarFallback className="text-xs bg-gray-300 text-slate-900">
                    {profile.full_name?.[0]?.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-slate-900 font-medium">
                  {profile.full_name || profile.username}
                </span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-100 border border-red-300 rounded-lg text-red-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Passcode Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="passcode" className="text-gray-700">
                Passcode
              </Label>
              <Input
                id="passcode"
                type="text"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character passcode"
                className="bg-gray-50 border-gray-300 text-slate-900 text-center text-lg tracking-[0.5em] font-mono uppercase"
                maxLength={6}
                required
                autoFocus
                autoComplete="off"
              />
              <p className="text-xs text-gray-600 text-center">
                The passcode was shared by the meeting host
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                className="flex-1 border-gray-300 text-slate-900 hover:bg-gray-100"
                onClick={handleGoBack}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={loading || passcode.length < 4}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Lock className="h-4 w-4 mr-2" />
                )}
                Join Meeting
              </Button>
            </div>
          </form>

          {/* Help text */}
          <p className="text-xs text-gray-500 text-center">
            If you were invited by the host, contact them for the passcode
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
