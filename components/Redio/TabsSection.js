'use client';

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Play, Pause, SkipBack, SkipForward, Volume2, X } from "lucide-react";
import StickyPlayer from "@/components/Redio/StickyPlayer"
const programsData = [
    {
      id: 1,
      title: "Becoming CEO",
      subtitle: "Navigating the High-Stakes Journey to the Top",
      category: "Podcast",
      image: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=200&fit=crop",
      gradient: "from-purple-600 to-purple-900",
      description: "Join us as we explore the challenging path to executive leadership with real CEOs sharing their experiences.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
    },
    {
      id: 2,
      title: "Voices of the Earth",
      subtitle: "Real Stories, Real Impact",
      category: "Podcast", 
      image: "https://images.unsplash.com/photo-1594736797933-d0201ba2fe65?w=400&h=200&fit=crop",
      gradient: "from-orange-500 to-pink-600",
      description: "Environmental stories that matter, featuring activists and changemakers from around the world.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
    },
    {
      id: 3,
      title: "Tech Leaders",
      subtitle: "Innovation in the Digital Age",
      category: "Podcast",
      image: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400&h=200&fit=crop",
      gradient: "from-blue-600 to-indigo-900",
      description: "Insights from tech industry pioneers on innovation, startups, and the future of technology.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
    },
    {
      id: 4,
      title: "Financial Freedom",
      subtitle: "Smart Money Strategies",
      category: "Podcast",
      image: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400&h=200&fit=crop",
      gradient: "from-green-600 to-teal-900",
      description: "Expert advice on personal finance, investing, and building wealth for the future.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
    }
  ];
  
  const categoriesData = [
    {
      id: 1,
      title: "Business & Entrepreneurship",
      subtitle: "Building Tomorrow's Enterprises",
      category: "Category",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=200&fit=crop",
      gradient: "from-indigo-600 to-purple-900",
      description: "Stories and strategies from successful entrepreneurs and business leaders.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3"
    },
    {
      id: 2,
      title: "Technology & Innovation",
      subtitle: "Shaping the Digital Future",
      category: "Category",
      image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=200&fit=crop",
      gradient: "from-cyan-600 to-blue-900",
      description: "Exploring cutting-edge technology and its impact on society and business.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3"
    }
  ];
  
  const podcastsData = [
    {
      id: 1,
      title: "Women in Leadership",
      subtitle: "Inspiring Stories from the Top",
      category: "Podcast",
      image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=200&fit=crop",
      gradient: "from-rose-600 to-pink-900",
      description: "Powerful stories from women who have broken barriers and led with purpose.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3"
    },
    {
      id: 2,
      title: "Startup Chronicles",
      subtitle: "From Idea to IPO",
      category: "Podcast",
      image: "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=400&h=200&fit=crop",
      gradient: "from-amber-600 to-orange-900",
      description: "The journey of startups from conception to public offering, with founders sharing their stories.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3"
    }
  ];
  
  const liveStreamsData = [
    {
      id: 1,
      title: "Live Business Talk",
      subtitle: "Real-time Market Analysis",
      category: "Live Stream",
      image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=400&h=200&fit=crop",
      gradient: "from-red-600 to-rose-900",
      description: "Live discussions on current market trends and business insights.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3"
    },
    {
      id: 2,
      title: "Tech Talk Live",
      subtitle: "Latest in Technology",
      category: "Live Stream",
      image: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=400&h=200&fit=crop",
      gradient: "from-violet-600 to-purple-900",
      description: "Real-time discussions on the latest technology trends and innovations.",
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3"
    }
  ];
 
  
// Program Card Component
const ProgramCard = ({ program, onPlayClick }) => (
  <Dialog>
    <DialogTrigger asChild>
      <Card className="relative overflow-hidden bg-black/40 backdrop-blur-sm border-white/20 hover:scale-105 transition-transform duration-300 cursor-pointer h-80">
        <div className="relative h-full">
          <img 
            src={program.image} 
            alt={program.title}
            className="w-full h-full object-cover"
          />
          <div className={`absolute inset-0 bg-gradient-to-r ${program.gradient} opacity-80`}></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent"></div>

          <div className="absolute top-4 left-4">
            <span className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-white text-sm">
              {program.category}
            </span>
          </div>

          <Button 
            size="sm" 
            className="absolute top-4 right-4 bg-pink-500 hover:bg-pink-600 text-white rounded-full w-12 h-12"
            onClick={(e) => {
              e.stopPropagation();
              onPlayClick(program);
            }}
          >
            <Play className="h-5 w-5" />
          </Button>

          <div className="absolute bottom-0 left-0 right-0 p-6">
            <h3 className="text-2xl font-bold text-white mb-2">{program.title}</h3>
            <p className="text-white/80 text-sm">{program.subtitle}</p>
          </div>
        </div>
      </Card>
    </DialogTrigger>

    <DialogContent className="max-w-2xl bg-black/90 backdrop-blur-sm border-white/20 text-white">
      <DialogHeader>
        <DialogTitle className="text-2xl font-bold text-white">{program.title}</DialogTitle>
      </DialogHeader>

      <div className="space-y-4">
        <img 
          src={program.image} 
          alt={program.title}
          className="w-full h-64 object-cover rounded-lg"
        />

        <div className="space-y-2">
          <p className="text-white/80 text-lg">{program.subtitle}</p>
          <p className="text-white/70">{program.description}</p>
          <div className="flex items-center gap-2 mt-4">
            <span className="bg-pink-500/20 px-3 py-1 rounded-full text-pink-300 text-sm">
              {program.category}
            </span>
          </div>
        </div>

        <div className="flex justify-center pt-4">
          <Button 
            size="lg" 
            className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
            onClick={() => onPlayClick(program)}
          >
            <Play className="h-5 w-5 mr-2" />
            Play Now
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

// Tabs Section Main Component
 const TabsSection = () => {
  const [currentPlaying, setCurrentPlaying] = useState(null);

  const handlePlayClick = (program) => {
    setCurrentPlaying(program);
  };

  const handleClosePlayer = () => {
    setCurrentPlaying(null);
  };

  return (
    <>
      {currentPlaying && (
        <StickyPlayer program={currentPlaying} onClose={handleClosePlayer} />
      )}
      
      <section className={`py-16 px-4 ${currentPlaying ? 'pt-32' : ''}`}>
        <div className="w-full">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold text-white">Explore Content</h2>
            <Button variant="ghost" className="text-pink-400 hover:text-pink-300">
              View All →
            </Button>
          </div>

          <Tabs defaultValue="programs" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-4 bg-black/40 backdrop-blur-sm border-white/20">
              <TabsTrigger value="programs" className="text-white data-[state=active]:bg-pink-500 data-[state=active]:text-white">Programs</TabsTrigger>
              <TabsTrigger value="categories" className="text-white data-[state=active]:bg-pink-500 data-[state=active]:text-white">Categories</TabsTrigger>
              <TabsTrigger value="podcasts" className="text-white data-[state=active]:bg-pink-500 data-[state=active]:text-white">Podcasts</TabsTrigger>
              <TabsTrigger value="livestreams" className="text-white data-[state=active]:bg-pink-500 data-[state=active]:text-white">Live Streams</TabsTrigger>
            </TabsList>

            <TabsContent value="programs" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {programsData.map((program) => (
                  <ProgramCard key={program.id} program={program} onPlayClick={handlePlayClick} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="categories" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {categoriesData.map((category) => (
                  <ProgramCard key={category.id} program={category} onPlayClick={handlePlayClick} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="podcasts" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {podcastsData.map((podcast) => (
                  <ProgramCard key={podcast.id} program={podcast} onPlayClick={handlePlayClick} />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="livestreams" className="mt-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {liveStreamsData.map((stream) => (
                  <ProgramCard key={stream.id} program={stream} onPlayClick={handlePlayClick} />
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>
    </>
  );
};
export default TabsSection
