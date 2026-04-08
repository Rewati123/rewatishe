"use client"

import { TrendingUp, TrendingDown } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "./ui-primitives"
import { formatCount } from "@/lib/utils/dashboard-utils"

/**
 * StatCard — displays a single KPI metric with optional trend indicator.
 *
 * @param {object}  props
 * @param {string}  props.label
 * @param {number}  props.value
 * @param {React.ElementType} props.icon
 * @param {string}  props.color        icon foreground colour (hex/rgb)
 * @param {string}  props.bgColor      icon background / radial overlay colour
 * @param {boolean} [props.loading]
 * @param {number}  [props.trend]      % change vs prev period (positive = up)
 */
export default function StatCard({ label, value, icon: Icon, color, bgColor, loading, trend }) {
  return (
    <Card className="relative overflow-hidden border-0 shadow-sm ring-1 ring-slate-200/80 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0">
      {/* soft radial background tint */}
      <div
        className="absolute inset-0 opacity-40 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse at top right, ${bgColor} 0%, transparent 70%)`,
        }}
      />

      <CardContent className="relative p-3 sm:p-4 lg:p-5">
        <div className="flex items-start justify-between gap-2">
          {/* left — label + value + trend */}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-slate-500 mb-1 truncate">
              {label}
            </p>

            {loading ? (
              <Skeleton className="h-7 w-20 sm:h-9 sm:w-28 mt-1" />
            ) : (
              <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
                {formatCount(value)}
              </p>
            )}

            {trend !== undefined && !loading && (
              <div className="mt-1.5 sm:mt-2 flex items-center gap-1">
                {trend >= 0 ? (
                  <TrendingUp className="h-3 w-3 text-emerald-500 shrink-0" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-red-500 shrink-0" />
                )}
                <span
                  className={`text-[10px] sm:text-xs font-semibold ${
                    trend >= 0 ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {Math.abs(trend)}% vs last month
                </span>
              </div>
            )}
          </div>

          {/* right — icon bubble */}
          <div
            className="flex h-9 w-9 sm:h-10 sm:w-10 lg:h-11 lg:w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: bgColor }}
          >
            <Icon className="h-4 w-4 sm:h-5 sm:w-5" style={{ color }} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}