"use client"

import { AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"

// ─── Skeleton ─────────────────────────────────────────────────────────────────

export const Skeleton = ({ className = "", style }) => (
  <div
    className={`animate-pulse rounded-lg bg-slate-100 ${className}`}
    style={style}
  />
)

// ─── Empty State ──────────────────────────────────────────────────────────────

export const EmptyState = ({ message }) => (
  <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center px-4">
    <div className="mb-3 rounded-full bg-slate-100 p-2.5 sm:p-3">
      <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
    </div>
    <p className="text-xs sm:text-sm text-slate-500">{message}</p>
  </div>
)

// ─── Section Header ───────────────────────────────────────────────────────────

export const SectionHeader = ({ icon: Icon, title, description }) => (
  <div className="flex items-center gap-2 px-4 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
    <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
      <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600" />
    </div>
    <div className="min-w-0">
      <p className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
        {title}
      </p>
      {description && (
        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
          {description}
        </p>
      )}
    </div>
  </div>
)

// ─── Ranked List Item ─────────────────────────────────────────────────────────

export const RankedItem = ({ index, title, barWidth, barColor, badge, badgeVariant = "outline" }) => (
  <div className="group flex items-center gap-2 sm:gap-3 rounded-xl p-2.5 sm:p-3 transition-colors hover:bg-slate-50">
    <span className="flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] sm:text-xs font-bold text-slate-500 group-hover:bg-slate-200">
      {index + 1}
    </span>
    <div className="min-w-0 flex-1">
      <p className="truncate text-xs sm:text-sm font-medium text-slate-800">{title}</p>
      <div className="mt-1 h-1 w-full rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${barWidth}%`, background: barColor }}
        />
      </div>
    </div>
    <Badge
      variant={badgeVariant}
      className="shrink-0 text-[10px] sm:text-xs font-semibold whitespace-nowrap px-2 py-0.5"
    >
      {badge}
    </Badge>
  </div>
)

// ─── Custom Chart Tooltip ─────────────────────────────────────────────────────

import { formatAmount, formatCount } from "@/lib/utils/dashboard-utils"

export const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-xl text-xs sm:text-sm max-w-[180px] sm:max-w-none">
      <p className="font-semibold text-slate-700 mb-1.5 truncate">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full shrink-0" style={{ background: entry.color }} />
          <span className="text-slate-500">{entry.name}:</span>
          <span className="font-semibold text-slate-800">
            {entry.name === "Revenue"
              ? formatAmount(entry.value)
              : formatCount(entry.value)}
          </span>
        </div>
      ))}
    </div>
  )
}