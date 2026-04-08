"use client"
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Play, Pause, SkipBack, SkipForward, Volume2, Heart, Share2, Database } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import useRadioDb from "@/hooks/useRadioDb";

export const PlayerSection = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState([75]);
  const audioRef = useRef(null);

  const { 
    isConnected, 
    currentLiveStream, 
    listenerCount, 
    featuredPrograms,
    incrementPlayCount,
    refreshListenerCount 
  } = useRadioDb();

  // Handle play/pause with database stream
  const handlePlayPause = async () => {
    if (!audioRef.current) {
      return;
    }

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      try {
        // Use current live stream URL from database or fallback
        const streamUrl = currentLiveStream?.stream_url || 
                         "https://stream.sheconomy.in/live";
        
        if (audioRef.current.src !== streamUrl) {
          audioRef.current.src = streamUrl;
        }
        
        await audioRef.current.play();
        setIsPlaying(true);

        // Increment play count if current live stream
        if (currentLiveStream?.id) {
          await incrementPlayCount(currentLiveStream.id);
        }

        // Refresh listener count
        await refreshListenerCount();
      } catch (error) {
        console.error('Failed to play radio stream:', error);
        setIsPlaying(false);
      }
    }
  };

  // Handle volume change
  const handleVolumeChange = (newVolume) => {
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume[0] / 100;
    }
  };

  // Get display data from database or fallback
  const getDisplayData = () => {
    if (currentLiveStream) {
      return {
        title: currentLiveStream.title,
        host: `Live Stream ${currentLiveStream.id.slice(0, 8)}`,
        description: currentLiveStream.description || "Live from sheconomy_radio_db",
        image: currentLiveStream.thumbnail_url || "https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=200&h=200&fit=crop",
        isLive: currentLiveStream.status === 'live',
        viewerCount: currentLiveStream.viewer_count || 0
      };
    }

    // Fallback to featured program if no live stream
    if (featuredPrograms.length > 0) {
      const featured = featuredPrograms[0];
      return {
        title: featured.title,
        host: featured.host,
        description: featured.description || "Featured program from database",
        image: featured.image_url || "https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=200&h=200&fit=crop",
        isLive: false,
        playCount: featured.program_stats?.[0]?.play_count || 0
      };
    }

    // Default fallback
    return {
      title: "SHEconomy Radio",
      host: "Database Powered",
      description: isConnected ? "Connected to sheconomy_radio_db" : "Offline Mode",
      image: "https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=200&h=200&fit=crop",
      isLive: false
    };
  };

  const displayData = getDisplayData();

  return (
    <section className="py-12 px-4 w-full">
      <div className="w-full">
        {/* Hidden audio element for radio stream */}
        <audio ref={audioRef} preload="none" />
        
        <Card className="bg-black/40 backdrop-blur-sm border-white/20 p-6 lg:p-8 w-full">
          {/* Database Status Bar */}
          <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/20">
            <div className="flex items-center gap-2">
              <Database className={`h-4 w-4 ${isConnected ? 'text-green-400' : 'text-red-400'}`} />
              <span className="text-sm text-white/80">
                {isConnected ? 'Connected to sheconomy_radio_db' : 'Database Offline'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm text-white/80">
              <span>{listenerCount} listeners</span>
              {displayData.isLive && (
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-red-400">LIVE</span>
                </div>
              )}
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            </div>
          </div>

          <div className="flex flex-col lg:flex-row items-center gap-6">
            {/* Album Art */}
            <div className="relative">
              <img 
                src={displayData.image} 
                alt="Current Show"
                className="w-32 h-32 rounded-lg object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent rounded-lg"></div>
              {isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
              {displayData.isLive && (
                <div className="absolute top-2 left-2">
                  <div className="bg-red-500 text-white text-xs px-2 py-1 rounded">
                    LIVE
                  </div>
                </div>
              )}
            </div>

            {/* Track Info */}
            <div className="flex-1 text-center lg:text-left">
              <h3 className="text-2xl font-bold text-white mb-1">{displayData.title}</h3>
              <p className="text-white/80 mb-2">Host: {displayData.host}</p>
              <p className="text-white/60 text-sm mb-2">{displayData.description}</p>
              
              {/* Database-specific info */}
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start text-xs text-white/50">
                <span>Source: Database</span>
                {displayData.viewerCount > 0 && (
                  <span>Viewers: {displayData.viewerCount}</span>
                )}
                {displayData.playCount > 0 && (
                  <span>Plays: {displayData.playCount}</span>
                )}
                {currentLiveStream?.category && (
                  <span>Category: {currentLiveStream.category}</span>
                )}
              </div>
            </div>

            {/* Player Controls */}
            <div className="flex flex-col items-center gap-4">
              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-white hover:bg-white/10"
                  disabled={!isConnected}
                  title="Previous not available for live streams"
                >
                  <SkipBack className="h-4 w-4" />
                </Button>
                
                <Button 
                  size="lg" 
                  className={`text-white rounded-full w-12 h-12 transition-all ${
                    isConnected 
                      ? 'bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600' 
                      : 'bg-gray-600 hover:bg-gray-700'
                  }`}
                  onClick={handlePlayPause}
                  disabled={!isConnected && !displayData}
                >
                  {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
                </Button>
                
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-white hover:bg-white/10"
                  disabled={!isConnected}
                  title="Next not available for live streams"
                >
                  <SkipForward className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-white hover:bg-white/10"
                  title="Add to favorites"
                >
                  <Heart className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-white" />
                  <Slider
                    value={volume}
                    onValueChange={handleVolumeChange}
                    max={100}
                    step={1}
                    className="w-20"
                    disabled={!isPlaying}
                  />
                </div>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-white hover:bg-white/10"
                  onClick={() => {
                    if (navigator.share) {
                      navigator.share({
                        title: displayData.title,
                        text: `Listen to ${displayData.title} on SHEconomy Radio`,
                        url: window.location.href
                      });
                    }
                  }}
                >
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Database Info Footer */}
          <div className="mt-6 pt-4 border-t border-white/20">
            <div className="flex justify-between items-center text-xs text-white/50">
              <span>Powered by sheconomy_radio_db</span>
              <span>{isConnected ? 'Real-time data' : 'Cached data'}</span>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
};
