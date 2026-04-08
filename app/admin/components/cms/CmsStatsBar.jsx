"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  FileText,
  CheckCircle2,
  Clock,
  Archive,
  Eye,
  ThumbsUp,
  MessageSquare,
  Image as ImageIcon,
} from "lucide-react";

const StatCard = ({ title, value, icon: Icon, color = "text-muted-foreground", sub }) => (
  <Card className="hover:shadow-md transition-shadow">
    <CardHeader className="flex flex-row items-center justify-between pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">
        {title}
      </CardTitle>
      <Icon className={`h-4 w-4 ${color}`} />
    </CardHeader>
    <CardContent>
      <p className="text-2xl font-bold">{value ?? 0}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </CardContent>
  </Card>
);

export default function CmsStatsBar({ stats = {} }) {
  const {
    total = 0,
    published = 0,
    draft = 0,
    scheduled = 0,
    archived = 0,
    totalViews = 0,
    totalLikes = 0,
    totalComments = 0,
    totalMedia = 0,
  } = stats;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3">
      <StatCard title="Total" value={total} icon={FileText} />
      <StatCard
        title="Published"
        value={published}
        icon={CheckCircle2}
        color="text-green-500"
      />
      <StatCard
        title="Drafts"
        value={draft}
        icon={FileText}
        color="text-yellow-500"
      />
      <StatCard
        title="Scheduled"
        value={scheduled}
        icon={Clock}
        color="text-blue-500"
      />
      <StatCard
        title="Archived"
        value={archived}
        icon={Archive}
        color="text-muted-foreground"
      />
      <StatCard title="Views" value={totalViews.toLocaleString()} icon={Eye} />
      <StatCard title="Likes" value={totalLikes} icon={ThumbsUp} color="text-pink-500" />
      <StatCard
        title="Comments"
        value={totalComments}
        icon={MessageSquare}
        color="text-purple-500"
      />
    </div>
  );
}
