"use client";

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Clock, 
  Radio, 
  RefreshCw,
  Database,
  Users,
  Play
} from 'lucide-react';
import useRadioDb from '@/hooks/useRadioDb';

const RadioSchedulePage = () => {
  const { 
    isConnected, 
    upcomingBroadcasts, 
    liveStreams,
    currentLiveStream,
    loadUpcomingBroadcasts,
    isLoading,
    error 
  } = useRadioDb();

  const [lastUpdated, setLastUpdated] = useState(null);

  const refreshData = async () => {
    try {
      await loadUpcomingBroadcasts(10);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to refresh schedule:', err);
    }
  };

  useEffect(() => {
    if (upcomingBroadcasts.length > 0) {
      setLastUpdated(new Date());
    }
  }, [upcomingBroadcasts]);

  // Format schedule data for display
  const formatScheduleData = () => {
    const scheduleItems = [];

    // Add current live stream
    if (currentLiveStream) {
      scheduleItems.push({
        id: currentLiveStream.id,
        time: new Date(currentLiveStream.started_at).toLocaleTimeString(),
        title: currentLiveStream.title,
        host: `Live Stream ${currentLiveStream.id.slice(0, 8)}`,
        description: currentLiveStream.description || 'Live streaming now',
        isLive: true,
        isNext: false,
        duration: null,
        category: currentLiveStream.category,
        viewers: currentLiveStream.viewer_count
      });
    }

    // Add upcoming broadcasts
    upcomingBroadcasts.forEach(broadcast => {
      scheduleItems.push({
        id: broadcast.id,
        time: new Date(broadcast.scheduled_for).toLocaleTimeString(),
        title: broadcast.title,
        host: broadcast.programs?.host || 'TBA',
        description: broadcast.description || 'Upcoming broadcast',
        isLive: false,
        isNext: scheduleItems.length === 1, // First upcoming after live
        duration: broadcast.duration,
        category: broadcast.programs?.category || 'General',
        scheduledFor: broadcast.scheduled_for
      });
    });

    return scheduleItems;
  };

  const scheduleData = formatScheduleData();

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-slate-900 to-pink-900 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Radio Schedule
          </h1>
          <p className="text-white/80">
            Programming schedule from sheconomy_radio_db
          </p>
        </div>

        {/* Database Status */}
        <Card className="mb-6 p-4 bg-black/40 backdrop-blur-sm border-white/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className={`h-5 w-5 ${isConnected ? 'text-green-400' : 'text-red-400'}`} />
              <div>
                <span className="text-white font-medium">
                  {isConnected ? 'Connected to sheconomy_radio_db' : 'Database Offline'}
                </span>
                {lastUpdated && (
                  <p className="text-sm text-white/60">
                    Last updated: {lastUpdated.toLocaleTimeString()}
                  </p>
                )}
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                onClick={refreshData}
                size="sm"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10"
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </Card>

        {/* Database Stats */}
        {isConnected && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
              <div className="text-2xl font-bold text-white">{upcomingBroadcasts.length}</div>
              <div className="text-sm text-white/60">Scheduled</div>
            </Card>
            <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
              <div className="text-2xl font-bold text-white">{liveStreams.length}</div>
              <div className="text-sm text-white/60">Live Streams</div>
            </Card>
            <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
              <div className="text-2xl font-bold text-white">
                {currentLiveStream ? 'LIVE' : 'OFFLINE'}
              </div>
              <div className="text-sm text-white/60">Status</div>
            </Card>
            <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
              <div className="text-2xl font-bold text-white">24/7</div>
              <div className="text-sm text-white/60">Available</div>
            </Card>
          </div>
        )}

        {/* Error State */}
        {error && (
          <Card className="mb-6 p-4 bg-red-500/20 border-red-500/30">
            <p className="text-red-200">
              Error loading schedule: {error}
            </p>
          </Card>
        )}

        {/* Schedule Grid */}
        {isLoading ? (
          <div className="grid gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-6 bg-black/40 backdrop-blur-sm border-white/20">
                <div className="animate-pulse">
                  <div className="h-4 bg-white/20 rounded mb-2"></div>
                  <div className="h-6 bg-white/20 rounded mb-4"></div>
                  <div className="h-3 bg-white/20 rounded w-3/4"></div>
                </div>
              </Card>
            ))}
          </div>
        ) : scheduleData.length > 0 ? (
          <div className="grid gap-4">
            {scheduleData.map((show) => (
              <Card key={show.id} className="p-6 bg-black/40 backdrop-blur-sm border-white/20 hover:bg-black/60 transition-all">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-pink-400">
                      <Clock className="h-4 w-4" />
                      <span className="font-medium">{show.time}</span>
                    </div>
                    {show.isLive && (
                      <Badge variant="destructive" className="text-xs animate-pulse">
                        🔴 LIVE NOW
                      </Badge>
                    )}
                    {show.isNext && !show.isLive && (
                      <Badge variant="secondary" className="text-xs">
                        UP NEXT
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Radio className="h-5 w-5 text-white/60" />
                    <span className="text-xs text-white/60">Database</span>
                  </div>
                </div>

                <h3 className="text-xl font-bold text-white mb-2">
                  {show.title}
                </h3>
                
                <p className="text-white/80 mb-2">
                  Host: {show.host}
                </p>
                
                <p className="text-white/60 mb-4">
                  {show.description}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-white/60">
                    <div className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      <span>{show.category}</span>
                    </div>
                    {show.viewers && (
                      <div className="flex items-center gap-1">
                        <Users className="h-4 w-4" />
                        <span>{show.viewers} viewers</span>
                      </div>
                    )}
                    {show.duration && (
                      <span>Duration: {show.duration}</span>
                    )}
                  </div>
                  
                  {show.isLive && (
                    <Button
                      size="sm"
                      className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
                      asChild
                    >
                      <a href="/radio">
                        <Play className="h-4 w-4 mr-2" />
                        Listen Now
                      </a>
                    </Button>
                  )}
                </div>

                {/* Database-specific info */}
                <div className="mt-3 pt-3 border-t border-white/20 text-xs text-white/40">
                  <span>ID: {show.id.slice(0, 8)} • Source: sheconomy_radio_db</span>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-8 bg-black/40 backdrop-blur-sm border-white/20 text-center">
            <Radio className="h-12 w-12 text-white/40 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">No Schedule Available</h3>
            <p className="text-white/60 mb-4">
              {isConnected 
                ? 'No upcoming broadcasts found in database' 
                : 'Connect to database to view schedule'
              }
            </p>
            <Button onClick={refreshData} variant="outline" className="border-white/20 text-white hover:bg-white/10">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Schedule
            </Button>
          </Card>
        )}

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-white/60 text-sm">
            Schedule data powered by{' '}
            <span className="text-pink-400 font-semibold">sheconomy_radio_db</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RadioSchedulePage;
