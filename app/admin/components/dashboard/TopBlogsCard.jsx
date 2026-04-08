"use client"

import { useState } from "react"
import { Eye, Heart } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { SectionHeader, Skeleton, EmptyState, RankedItem } from "./ui-primitives"
import { formatCount } from "@/lib/utils/dashboard-utils"

/**
 * TopBlogsCard — tabbed list showing Most Viewed and Most Liked blog posts.
 *
 * @param {object}  props
 * @param {Array}   props.topViewed   [{ id, title, views, likes }]
 * @param {Array}   props.topLiked    [{ id, title, views, likes }]
 * @param {boolean} props.loading
 */
export default function TopBlogsCard({ topViewed = [], topLiked = [], loading }) {
  const skeletonRows = Array.from({ length: 5 })

  return (
    <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
      <SectionHeader
        icon={Eye}
        title="Top Blog Performance"
        description="Most viewed and most liked published posts"
      />

      <CardContent className="px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5">
        <Tabs defaultValue="views">
          <TabsList className="mb-3 h-8 w-full sm:w-auto">
            <TabsTrigger value="views" className="text-xs gap-1.5 flex items-center">
              <Eye className="h-3 w-3" />
              Most Viewed
            </TabsTrigger>
            <TabsTrigger value="likes" className="text-xs gap-1.5 flex items-center">
              <Heart className="h-3 w-3" />
              Most Liked
            </TabsTrigger>
          </TabsList>

          {/* ── Most Viewed ── */}
          <TabsContent value="views" className="mt-0">
            {loading ? (
              <div className="space-y-2.5">
                {skeletonRows.map((_, i) => (
                  <Skeleton key={i} className="h-11 w-full" />
                ))}
              </div>
            ) : topViewed.length === 0 ? (
              <EmptyState message="No published blog data found." />
            ) : (
              <div className="space-y-0.5">
                {topViewed.map((blog, index) => {
                  const maxViews = topViewed[0]?.views || 1
                  return (
                    <RankedItem
                      key={blog.id}
                      index={index}
                      title={blog.title}
                      barWidth={(blog.views / maxViews) * 100}
                      barColor="#818cf8"
                      badge={`${formatCount(blog.views)} views`}
                    />
                  )
                })}
              </div>
            )}
          </TabsContent>

          {/* ── Most Liked ── */}
          <TabsContent value="likes" className="mt-0">
            {loading ? (
              <div className="space-y-2.5">
                {skeletonRows.map((_, i) => (
                  <Skeleton key={i} className="h-11 w-full" />
                ))}
              </div>
            ) : topLiked.length === 0 ? (
              <EmptyState message="No blog like data found." />
            ) : (
              <div className="space-y-0.5">
                {topLiked.map((blog, index) => {
                  const maxLikes = topLiked[0]?.likes || 1
                  return (
                    <RankedItem
                      key={blog.id}
                      index={index}
                      title={blog.title}
                      barWidth={(blog.likes / maxLikes) * 100}
                      barColor="#f472b6"
                      badge={`${formatCount(blog.likes)} likes`}
                    />
                  )
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}