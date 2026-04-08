"use client";

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Play, 
  Clock, 
  Database, 
  Users, 
  Heart,
  Share2,
  RefreshCw
} from 'lucide-react';
import useRadioDb from '@/hooks/useRadioDb';

const RadioProgramsPage = () => {
  const { 
    isConnected, 
    programs,
    featuredPrograms, 
    loadPrograms,
    incrementPlayCount,
    isLoading,
    error 
  } = useRadioDb();

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [playingProgram, setPlayingProgram] = useState(null);

  const loadMorePrograms = async () => {
    try {
      await loadPrograms(currentPage + 1, 12, selectedCategory);
      setCurrentPage(prev => prev + 1);
    } catch (err) {
      console.error('Failed to load more programs:', err);
    }
  };

  const handlePlayProgram = async (program) => {
    setPlayingProgram(program);
    
    // Increment play count in database
    if (program.id) {
      await incrementPlayCount(program.id);
    }
  };

  const allPrograms = [...featuredPrograms, ...programs];
  const uniquePrograms = allPrograms.filter((program, index, self) => 
    index === self.findIndex(p => p.id === program.id)
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-slate-900 to-pink-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">
            Radio Programs
          </h1>
          <p className="text-white/80">
            Discover programs from sheconomy_radio_db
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
                <p className="text-sm text-white/60">
                  {isConnected 
                    ? `${uniquePrograms.length} programs loaded from database` 
                    : 'Unable to load programs from database'
                  }
                </p>
              </div>
            </div>
            
            <Badge 
              variant="outline" 
              className={`${isConnected ? 'border-green-500/30 text-green-400' : 'border-red-500/30 text-red-400'}`}
            >
              {isConnected ? 'Online' : 'Offline'}
            </Badge>
          </div>
        </Card>

        {/* Error Display */}
        {error && (
          <Card className="mb-6 p-4 bg-red-500/20 border-red-500/30">
            <p className="text-red-200">
              Database Error: {error}
            </p>
          </Card>
        )}

        {/* Currently Playing */}
        {playingProgram && (
          <Card className="mb-6 p-4 bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-500/30">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Play className="h-5 w-5 text-pink-400" />
                <span className="text-pink-400 font-medium">Now Playing</span>
              </div>
              <div>
                <h3 className="font-semibold text-white">{playingProgram.title}</h3>
                <p className="text-sm text-white/70">by {playingProgram.host}</p>
              </div>
            </div>
          </Card>
        )}

        {/* Featured Programs */}
        {featuredPrograms.length > 0 && (
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Featured Programs</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredPrograms.slice(0, 6).map((program) => (
                <Card key={program.id} className="p-4 bg-black/40 backdrop-blur-sm border border-pink-500/30 hover:bg-black/60 transition-all">
                  <div className="flex justify-between items-start mb-3">
                    <Badge variant="secondary" className="bg-pink-500/20 text-pink-300">
                      Featured
                    </Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-white hover:bg-white/10"
                      onClick={() => handlePlayProgram(program)}
                    >
                      <Play className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  {program.image_url && (
                    <img 
                      src={program.image_url} 
                      alt={program.title}
                      className="w-full h-32 object-cover rounded-lg mb-3"
                    />
                  )}
                  
                  <h3 className="font-semibold text-white mb-2">{program.title}</h3>
                  <p className="text-sm text-white/80 mb-2">Host: {program.host}</p>
                  <p className="text-xs text-white/60 mb-3 line-clamp-2">{program.description}</p>
                  
                  <div className="flex justify-between items-center text-xs text-white/50">
                    <span>{program.category}</span>
                    <span>{program.program_stats?.[0]?.play_count || 0} plays</span>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* All Programs */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">All Programs</h2>
          
          {isLoading && programs.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i} className="p-4 bg-black/40 backdrop-blur-sm border-white/20">
                  <div className="animate-pulse">
                    <div className="h-32 bg-white/20 rounded-lg mb-3"></div>
                    <div className="h-4 bg-white/20 rounded mb-2"></div>
                    <div className="h-3 bg-white/20 rounded mb-2"></div>
                    <div className="h-3 bg-white/20 rounded w-3/4"></div>
                  </div>
                </Card>
              ))}
            </div>
          ) : uniquePrograms.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {uniquePrograms.map((program) => (
                  <Card key={program.id} className="p-4 bg-black/40 backdrop-blur-sm border-white/20 hover:bg-black/60 transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-2">
                        {program.featured && (
                          <Badge variant="secondary" className="bg-pink-500/20 text-pink-300 text-xs">
                            Featured
                          </Badge>
                        )}
                        <Badge variant="outline" className="border-white/30 text-white/70 text-xs">
                          {program.category}
                        </Badge>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-white hover:bg-white/10"
                        onClick={() => handlePlayProgram(program)}
                      >
                        <Play className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    {program.image_url && (
                      <img 
                        src={program.image_url} 
                        alt={program.title}
                        className="w-full h-32 object-cover rounded-lg mb-3"
                      />
                    )}
                    
                    <h3 className="font-semibold text-white mb-2 line-clamp-2">{program.title}</h3>
                    <p className="text-sm text-white/80 mb-2">Host: {program.host}</p>
                    <p className="text-xs text-white/60 mb-3 line-clamp-2">{program.description}</p>
                    
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-4 text-xs text-white/50">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{program.duration || 'Variable'}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          <span>{program.program_stats?.[0]?.play_count || 0}</span>
                        </div>
                      </div>
                      
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 p-1">
                          <Heart className="h-3 w-3" />
                        </Button>
                        <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 p-1">
                          <Share2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>

                    {/* Database Info */}
                    <div className="mt-2 pt-2 border-t border-white/20 text-xs text-white/40">
                      ID: {program.id.slice(0, 8)} • DB: sheconomy_radio_db
                    </div>
                  </Card>
                ))}
              </div>

              {/* Load More Button */}
              <div className="text-center mt-8">
                <Button
                  onClick={loadMorePrograms}
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10"
                  disabled={isLoading}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Load More Programs
                </Button>
              </div>
            </>
          ) : (
            <Card className="p-8 bg-black/40 backdrop-blur-sm border-white/20 text-center">
              <Database className="h-12 w-12 text-white/40 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-white mb-2">No Programs Found</h3>
              <p className="text-white/60">
                {isConnected 
                  ? 'No programs available in database' 
                  : 'Connect to database to view programs'
                }
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default RadioProgramsPage;
