"use client"

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import { Card, CardContent } from "@/components/ui/card"
import { BarChart3 } from "lucide-react"
import { SectionHeader, Skeleton, EmptyState } from "./ui-primitives"
import { STATUS_PALETTE } from "@/lib/utils/dashboard-utils"
import { formatCount } from "@/lib/utils/dashboard-utils"

/**
 * OrderStatusDonut — donut chart + legend list for order status breakdown.
 *
 * @param {object}  props
 * @param {Array}   props.data      [{ status, count, percentage }]
 * @param {boolean} props.loading
 * @param {boolean} props.isMobile
 */
export default function OrderStatusDonut({ data = [], loading, isMobile }) {
  const height = isMobile ? 155 : 185
  const total = data.reduce((acc, d) => acc + d.count, 0)

  return (
    <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
      <SectionHeader
        icon={BarChart3}
        title="Order Status"
        description="Distribution by lifecycle stage"
      />

      <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
        {loading ? (
          <Skeleton className="w-full rounded-lg" style={{ height: height + 90 }} />
        ) : data.length === 0 ? (
          <EmptyState message="No order status data found." />
        ) : (
          <>
            <ResponsiveContainer width="100%" height={height}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={isMobile ? 38 : 50}
                  outerRadius={isMobile ? 64 : 80}
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {data.map((_, i) => (
                    <Cell
                      key={`cell-${i}`}
                      fill={STATUS_PALETTE[i % STATUS_PALETTE.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const d = payload[0].payload
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs sm:text-sm">
                        <p className="font-semibold text-slate-800">{d.status}</p>
                        <p className="text-slate-500">
                          {formatCount(d.count)} ({d.percentage.toFixed(1)}%)
                        </p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="mt-2 space-y-1.5">
              {data.map((d, i) => (
                <div key={d.status} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full shrink-0"
                      style={{ background: STATUS_PALETTE[i % STATUS_PALETTE.length] }}
                    />
                    <span className="text-[10px] sm:text-xs text-slate-600 truncate capitalize">
                      {d.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="h-1.5 w-12 sm:w-16 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(d.count / (total || 1)) * 100}%`,
                          background: STATUS_PALETTE[i % STATUS_PALETTE.length],
                        }}
                      />
                    </div>
                    <span className="text-[10px] sm:text-xs font-semibold text-slate-700 w-6 sm:w-8 text-right tabular-nums">
                      {formatCount(d.count)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}