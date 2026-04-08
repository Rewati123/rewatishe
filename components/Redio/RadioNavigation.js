"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Radio, 
  Podcast, 
  Calendar, 
  Users, 
  Heart, 
  Mic,
  PlayCircle,
  PauseCircle,
  Database,
  Wifi,
  WifiOff,
  RefreshCw
} from "lucide-react";
import Link from "next/link";
import useRadioDb from "@/hooks/useRadioDb";

const RadioNavigation = () => {
  const router = useRouter();
  const {
    isConnected,
    currentLiveStream,
    listenerCount,
    featuredPrograms,
    liveStreams,
    isLoading,
    error,
    refreshAll
  } = useRadioDb();

  const navigationItems = [
    {
      href: "/radio",
      icon: Radio,
      label: "Live Radio",
      description: "Listen to live shows from sheconomy_radio_db",
      badge: isConnected && currentLiveStream ? "LIVE" : null,
      badgeColor: "destructive"
    },
    {
      href: "/radio/podcasts",
      icon: Podcast,
      label: "Podcasts",
      description: "Browse podcast episodes from database",
      badge: null
    },
    {
      href: "/radio/schedule",
      icon: Calendar,
      label: "Schedule",
      description: "View upcoming shows and programs",
      badge: null
    },
    {
      href: "/radio/record",
      icon: Mic,
      label: "Record",
      description: "Record your own show or podcast",
      badge: "NEW",
      badgeColor: "secondary"
    },
    {
      href: "/radio/favorites",
      icon: Heart,
      label: "Favorites",
      description: "Your saved shows and episodes",
      badge: null
    },
    {
      href: "/radio/community",
      icon: Users,
      label: "Community",
      description: "Connect with other listeners",
      badge: null
    }
  ];

  const handleRefresh = async () => {
    try {
      await refreshAll();
    } catch (error) {
      console.error('Failed to refresh radio data:', error);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto p-4">
      {/* Database Connection Status Card */}
      <Card className="mb-6 p-4 bg-gradient-to-r from-purple-900/20 to-pink-900/20 border-white/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Database className="h-5 w-5 text-blue-400" />
            <div>
              <h3 className="font-semibold text-white">
                {isConnected ? 'Connected to sheconomy_radio_db' : 'Database Offline'}
              </h3>
              <p className="text-sm text-white/70">
                {isConnected 
                  ? `${listenerCount} listeners • ${featuredPrograms.length} featured programs • ${liveStreams.length} live streams` 
                  : 'Unable to connect to radio database'
                }
              </p>
              {currentLiveStream && (
                <p className="text-sm text-pink-300">
                  Now Live: {currentLiveStream.title}
                </p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={handleRefresh}
              size="sm"
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            
            {isConnected ? (
              <Badge variant="outline" className="border-green-500/30 text-green-400">
                <Wifi className="h-3 w-3 mr-1" />
                Online
              </Badge>
            ) : (
              <Badge variant="outline" className="border-red-500/30 text-red-400">
                <WifiOff className="h-3 w-3 mr-1" />
                Offline
              </Badge>
            )}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-3 p-2 bg-red-500/20 border border-red-500/30 rounded text-red-200 text-sm">
            Error: {error}
          </div>
        )}
      </Card>

      {/* Database Stats */}
      {isConnected && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
            <div className="text-2xl font-bold text-white">{featuredPrograms.length}</div>
            <div className="text-sm text-white/60">Featured Programs</div>
          </Card>
          <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
            <div className="text-2xl font-bold text-white">{liveStreams.length}</div>
            <div className="text-sm text-white/60">Live Streams</div>
          </Card>
          <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
            <div className="text-2xl font-bold text-white">{listenerCount}</div>
            <div className="text-sm text-white/60">Active Listeners</div>
          </Card>
          <Card className="p-4 bg-black/40 backdrop-blur-sm border-white/20 text-center">
            <div className="text-2xl font-bold text-white">
              {currentLiveStream ? 'LIVE' : 'OFFLINE'}
            </div>
            <div className="text-sm text-white/60">Status</div>
          </Card>
        </div>
      )}

      {/* Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          
          return (
            <Link key={item.href} href={item.href}>
              <Card className="p-6 bg-black/40 backdrop-blur-sm border-white/20 hover:bg-black/60 transition-all duration-200 cursor-pointer group">
                <div className="flex items-start justify-between mb-3">
                  <Icon className="h-6 w-6 text-white group-hover:text-pink-400 transition-colors" />
                  {item.badge && (
                    <Badge 
                      variant={item.badgeColor || "default"}
                      className="text-xs"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </div>
                
                <h3 className="font-semibold text-white mb-2 group-hover:text-pink-400 transition-colors">
                  {item.label}
                </h3>
                
                <p className="text-sm text-white/70 leading-relaxed">
                  {item.description}
                </p>

                {/* Special indicators */}
                {item.href === "/radio" && currentLiveStream && (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-red-400 font-medium">
                      LIVE: {currentLiveStream.title}
                    </span>
                  </div>
                )}
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Database Actions */}
      <Card className="mt-6 p-4 bg-black/40 backdrop-blur-sm border-white/20">
        <h3 className="font-semibold text-white mb-4">Database Quick Actions</h3>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
            onClick={() => router.push('/radio/programs')}
          >
            View All Programs
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
            onClick={() => router.push('/radio/categories')}
          >
            Browse Categories
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
            onClick={() => router.push('/radio/live')}
          >
            Live Streams
          </Button>

          <Button
            size="sm"
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
            onClick={() => router.push('/radio/stats')}
          >
            Database Stats
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default RadioNavigation;
