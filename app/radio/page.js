"use client";

import { HeroSection } from "@/components/Redio/HeroSection";
import { PlayerSection } from "@/components/Redio/PlayerSection";
import { ShowsGrid } from "@/components/Redio/ShowsGrid";
import TabsSection from "@/components/Redio/TabsSection";
import RadioNavigation from "@/components/Redio/RadioNavigation";
import AIContentRecommendations from "@/components/Redio/ai-content-recommendations";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Database, Wifi } from "lucide-react";
import useRadioDb from "@/hooks/useRadioDb";

const RedioPage = () => {
  const { isConnected, featuredPrograms, error } = useRadioDb();

  // Show database connection status at the top
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-slate-900 to-pink-900 w-full">
      {/* Database Status Banner */}
      <div className="w-full p-4">
        <Card className="max-w-6xl mx-auto p-4 bg-black/40 backdrop-blur-sm border-white/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className={`h-5 w-5 ${isConnected ? 'text-green-400' : 'text-red-400'}`} />
              <div>
                <span className="text-white font-medium">
                  {isConnected ? 'Connected to sheconomy_radio_db' : 'Database Connection Failed'}
                </span>
                <p className="text-sm text-white/60">
                  {isConnected
                    ? `${featuredPrograms.length} programs loaded • All data from database`
                    : error || 'Unable to connect to radio database'
                  }
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={`${isConnected ? 'border-green-500/30 text-green-400' : 'border-red-500/30 text-red-400'}`}
            >
              <Wifi className="h-3 w-3 mr-1" />
              {isConnected ? 'DB Online' : 'DB Offline'}
            </Badge>
          </div>
        </Card>
      </div>

      {/* Radio Navigation - connects to sheconomy_radio_db */}
      <RadioNavigation />

      <HeroSection />
      <PlayerSection />
      <ShowsGrid />
      <TabsSection />

      {/* AI-Powered Content Recommendations */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <AIContentRecommendations
          contentType="all"
          title="Recommended For You"
          limit={8}
        />
      </div>
    </div>
  );
};

export default RedioPage;
