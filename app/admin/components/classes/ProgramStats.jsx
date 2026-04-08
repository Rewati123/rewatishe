"use client";

import { Music, Play, Video, CheckCircle, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function ProgramStats({ stats }) {
  const statsConfig = [
    {
      label: "Total Programs",
      value: stats.total,
      icon: Music,
      color: "text-purple-600",
    },
    {
      label: "Audio",
      value: stats.audio,
      icon: Play,
      color: "text-blue-600",
    },
    {
      label: "Video",
      value: stats.video,
      icon: Video,
      color: "text-red-600",
    },
    {
      label: "Published",
      value: stats.published,
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      label: "Featured",
      value: stats.featured,
      icon: Star,
      color: "text-yellow-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
      {statsConfig.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
                <Icon className={`w-8 h-8 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
