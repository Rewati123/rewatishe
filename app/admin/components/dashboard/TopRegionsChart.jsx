"use client"

import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent } from "@/components/ui/card"
import { MapPin } from "lucide-react"
import { SectionHeader, Skeleton, EmptyState } from "./ui-primitives"
import { formatCount } from "@/lib/utils/dashboard-utils"

/**
 * TopRegionsChart — horizontal bar chart of order counts per delivery region.
 *
 * @param {object}  props
 * @param {Array}   props.data      [{ region, orders }]
 * @param {boolean} props.loading
 * @param {boolean} props.isMobile
 */
export default function TopRegionsChart({ data = [], loading, isMobile }) {
  const height = isMobile ? 210 : 265
  // Clip to 5 on mobile to avoid label crowding
  const chartData = isMobile ? data.slice(0, 5) : data

  return (
    <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
      <SectionHeader
        icon={MapPin}
        title="Top Order Regions"
        description="Geographic distribution of placed orders"
      />

      <CardContent className="px-1 pb-4 sm:px-3 sm:pb-5 lg:px-5 lg:pb-6">
        {loading ? (
          <Skeleton className="w-full rounded-lg" style={{ height }} />
        ) : data.length === 0 ? (
          <EmptyState message="No regional order data available." />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <BarChart
              data={chartData}
              margin={{ top: 5, right: 4, left: 0, bottom: isMobile ? 24 : 0 }}
            >
              <defs>
                <linearGradient id="gradBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0.85} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" vertical={false} />

              <XAxis
                dataKey="region"
                tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                angle={isMobile ? -30 : 0}
                textAnchor={isMobile ? "end" : "middle"}
                interval={0}
              />
              <YAxis
                tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={isMobile ? 26 : 34}
              />

              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg text-xs sm:text-sm">
                      <p className="font-semibold text-slate-800">{label}</p>
                      <p className="text-slate-500">
                        {formatCount(payload[0].value)} orders
                      </p>
                    </div>
                  )
                }}
              />

              <Bar
                dataKey="orders"
                fill="url(#gradBar)"
                name="Orders"
                radius={[5, 5, 0, 0]}
                maxBarSize={isMobile ? 32 : 52}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}