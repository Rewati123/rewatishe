"use client"

import {
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { Card, CardContent } from "@/components/ui/card"
import { Activity } from "lucide-react"
import { SectionHeader, Skeleton, EmptyState, ChartTooltip } from "./ui-primitives"
import { formatCompact } from "@/lib/utils/dashboard-utils"

/**
 * RevenueTrendChart — dual-axis area chart: Revenue (left) + Orders (right).
 *
 * @param {object}   props
 * @param {Array}    props.data          [{ period, revenue, orders }]
 * @param {boolean}  props.loading
 * @param {boolean}  props.isMobile
 */
export default function RevenueTrendChart({ data = [], loading, isMobile }) {
  const height = isMobile ? 200 : 290

  return (
    <Card className="xl:col-span-2 border-0 shadow-sm ring-1 ring-slate-200/80">
      <SectionHeader
        icon={Activity}
        title="Sales & Revenue Trend"
        description="Monthly revenue and order volume"
      />

      <CardContent className="px-2 pb-4 sm:px-4 sm:pb-5 lg:px-5 lg:pb-6">
        {loading ? (
          <Skeleton className="w-full rounded-lg" style={{ height }} />
        ) : data.length === 0 ? (
          <EmptyState message="No revenue data available yet." />
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 5, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradOrders" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" vertical={false} />

              <XAxis
                dataKey="period"
                tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                interval={isMobile ? 1 : 0}
              />
              <YAxis
                yAxisId="left"
                tickFormatter={formatCompact}
                tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={isMobile ? 38 : 50}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }}
                axisLine={false}
                tickLine={false}
                width={isMobile ? 26 : 32}
              />

              <Tooltip content={<ChartTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: isMobile ? 10 : 12, paddingTop: 10 }}
                iconType="circle"
                iconSize={7}
              />

              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                stroke="#6366f1"
                strokeWidth={2.5}
                fill="url(#gradRevenue)"
                name="Revenue"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
              <Area
                yAxisId="right"
                type="monotone"
                dataKey="orders"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#gradOrders)"
                name="Orders"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}