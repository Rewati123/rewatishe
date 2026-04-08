"use client";

import { User } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
// No need for ScrollArea import
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function TopCreators({ creators, mediaType }) {
  if (!creators || creators.length === 0) return null;

  return (
    <Card className="border-0 shadow-none rounded-none">
      <CardHeader className="px-0 pt-0">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold text-gray-900">
              Top Creators
            </CardTitle>
            <CardDescription className="text-gray-500">
              Discover popular content creators
            </CardDescription>
          </div>
          <Button
            variant="link"
            asChild
            className="text-pink-600 hover:text-pink-700 font-medium p-0 h-auto"
          >
            <Link href="/creators">View All</Link>
          </Button>
        </div>
      </CardHeader>
      
      <CardContent >
        {/* Custom scroll container without visible scrollbar */}
        <div className="w-full overflow-x-auto scrollbar-hide">
          <div className="flex gap-6 min-w-min">
            {creators.map((creator) => (
              <Card
                key={creator.id}
                className="group min-w-[140px] border-0 shadow-none transition-all  flex-shrink-0"
              >
                <Link
                  href={`/creators/${creator.id}`}
                  className="flex flex-col items-center gap-3 p-4"
                >
                  {/* Avatar with Verified Badge */}
                  <div className="relative">
                    <Avatar className="w-20 h-20 ring-2 ring-pink-100 group-hover:ring-pink-400 transition-all duration-300">
                      <AvatarImage
                        src={creator.avatar_url}
                        alt={creator.full_name || creator.username}
                        className="object-cover"
                      />
                      <AvatarFallback className="bg-gradient-to-br from-pink-400 to-purple-500">
                        <User className="w-8 h-8 text-white" />
                      </AvatarFallback>
                    </Avatar>
                    
                    {/* Verified Badge */}
                    <Badge 
                      className="absolute -bottom-1 -right-1 w-6 h-6 bg-pink-600 hover:bg-pink-700 rounded-full p-0 flex items-center justify-center border-2 border-white"
                    >
                      <svg 
                        className="w-3 h-3 text-white" 
                        fill="currentColor" 
                        viewBox="0 0 20 20"
                      >
                        <path 
                          fillRule="evenodd" 
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" 
                          clipRule="evenodd" 
                        />
                      </svg>
                    </Badge>
                  </div>

                  {/* Creator Info */}
                  <div className="text-center space-y-1">
                    <p className="font-semibold text-sm text-gray-900 truncate max-w-[120px] group-hover:text-pink-600 transition-colors">
                      {creator.full_name || creator.username}
                    </p>
                    {creator.follower_count > 0 && (
                      <p className="text-xs text-gray-500 font-medium">
                        {creator.follower_count >= 1000000
                          ? `${(creator.follower_count / 1000000).toFixed(1)}M`
                          : creator.follower_count >= 1000
                          ? `${(creator.follower_count / 1000).toFixed(1)}K`
                          : creator.follower_count}{" "}
                        followers
                      </p>
                    )}
                    
                    {/* Optional media type badge */}
                    {mediaType && (
                      <Badge 
                        variant="outline" 
                        className="text-xs font-normal text-gray-600"
                      >
                        {mediaType}
                      </Badge>
                    )}
                  </div>
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}