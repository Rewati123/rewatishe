"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Volume2, Headphones, Database, Users, Calendar } from "lucide-react";
import useRadioDb from "@/hooks/useRadioDb";

export const HeroSection = () => {
  const { 
    isConnected, 
    listenerCount, 
    currentLiveStream, 
    featuredPrograms,
    liveStreams,
    upcomingBroadcasts 
  } = useRadioDb();

  return (
    <section className="relative py-20 px-4 w-full">
      <div className="w-full text-center">
        {/* Database Connection Status Badge */}
        <div className="flex justify-center items-center gap-2 mb-6">
          <Badge 
            variant={isConnected ? "default" : "secondary"} 
            className={`${
              isConnected 
                ? 'bg-green-500/20 text-green-400 border-green-500/30' 
                : 'bg-red-500/20 text-red-400 border-red-500/30'
            }`}
          >
            <Database className="h-3 w-3 mr-1" />
            {isConnected ? 'Connected to sheconomy_radio_db' : 'Database Offline'}
          </Badge>
          
          {currentLiveStream && (
            <Badge variant="destructive" className="animate-pulse">
              🔴 LIVE
            </Badge>
          )}
        </div>

        <div className="w-full">
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold text-white mb-6 animate-fade-in">
            Empowering Women
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-purple-400">
              Through Radio
            </span>
          </h1>
          
          <p className="text-xl lg:text-2xl text-white/80 mb-4 w-full max-w-4xl mx-auto">
            Join thousands of women listening to inspiring stories, business insights, and empowering conversations from our database-powered radio platform
          </p>

          {/* Current Show/Program Info from Database */}
          {isConnected && currentLiveStream && (
            <div className="mb-8">
              <p className="text-lg text-pink-300 mb-2">
                🔴 Live Now: <span className="font-semibold">{currentLiveStream.title}</span>
              </p>
              <p className="text-white/70">
                {currentLiveStream.description}
              </p>
              <div className="flex justify-center items-center gap-4 mt-2 text-sm text-white/60">
                <span>{currentLiveStream.viewer_count || 0} viewers</span>
                <span>Category: {currentLiveStream.category || 'General'}</span>
              </div>
            </div>
          )}

          {/* Database Stats */}
          {isConnected && (
            <div className="mb-8">
              <div className="flex flex-wrap justify-center gap-6 text-white/70">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-pink-300">{featuredPrograms.length}</span>
                  <span>Featured Programs</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-pink-300">{liveStreams.length}</span>
                  <span>Live Streams</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-pink-300">{upcomingBroadcasts.length}</span>
                  <span>Upcoming Shows</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 lg:gap-6 justify-center items-center mb-12 w-full">
            <Button 
              size="lg" 
              className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white px-8 py-4 text-lg"
              asChild
            >
              <a href="/radio">
                <Play className="h-5 w-5 mr-2" />
                {currentLiveStream ? 'Join Live Stream' : 'Listen to Radio'}
              </a>
            </Button>
            
            <Button 
              variant="outline" 
              size="lg" 
              className="border-white/30 text-white hover:bg-white/10 px-8 py-4 text-lg"
              asChild
            >
              <a href="/radio/schedule">
                <Headphones className="h-5 w-5 mr-2" />
                Browse Programs
              </a>
            </Button>

            <Button 
              variant="ghost" 
              size="lg" 
              className="text-white hover:bg-white/10 px-6 py-4"
              asChild
            >
              <a href="/radio/podcasts">
                <Database className="h-4 w-4 mr-2" />
                Database Content
              </a>
            </Button>
          </div>

          <div className="flex items-center justify-center space-x-8 lg:space-x-12 text-white/60 w-full">
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
              <span>{isConnected ? 'Database Live' : 'Offline Mode'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Volume2 className="h-4 w-4" />
              <span>24/7 Content</span>
            </div>
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4" />
              <span>{isConnected ? `${listenerCount} Active` : 'Offline'}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4" />
              <span>Live from DB</span>
            </div>
          </div>

          {/* Featured Programs Preview */}
          {isConnected && featuredPrograms.length > 0 && (
            <div className="mt-12">
              <h3 className="text-xl font-semibold text-white mb-4">Featured Programs</h3>
              <div className="flex flex-wrap justify-center gap-4 max-w-4xl mx-auto">
                {featuredPrograms.slice(0, 3).map((program) => (
                  <div 
                    key={program.id} 
                    className="bg-black/40 backdrop-blur-sm border border-white/20 rounded-lg p-4 max-w-xs"
                  >
                    <h4 className="font-medium text-white mb-1">{program.title}</h4>
                    <p className="text-sm text-white/70 mb-2">{program.host}</p>
                    <p className="text-xs text-white/60">{program.category}</p>
                    <div className="mt-2 flex justify-between items-center text-xs text-white/50">
                      <span>{program.duration || 'Variable'}</span>
                      <span>{program.program_stats?.[0]?.play_count || 0} plays</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
