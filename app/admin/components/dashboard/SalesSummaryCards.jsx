"use client"

import { DollarSign, ShoppingBag, RotateCcw, CreditCard } from "lucide-react"
import StatCard from "./StatCard"

/**
 * SalesSummaryCards — four KPI cards derived from `salesSummary`.
 *
 * @param {object}  props
 * @param {object|null}  props.summary   salesSummary from useSalesAnalyticsStore
 * @param {boolean} props.loading
 */
export default function SalesSummaryCards({ summary, loading }) {
  const cards = [
    {
      label: "Total Revenue",
      value: summary?.total_revenue ?? 0,
      icon: DollarSign,
      color: "#6366f1",
      bgColor: "rgba(99,102,241,0.1)",
    },
    {
      label: "Total Sales",
      value: summary?.total_sales ?? 0,
      icon: ShoppingBag,
      color: "#10b981",
      bgColor: "rgba(16,185,129,0.1)",
    },
    {
      label: "Returns",
      value: summary?.total_returns ?? 0,
      icon: RotateCcw,
      color: "#ef4444",
      bgColor: "rgba(239,68,68,0.1)",
    },
    {
      label: "Avg Order Value",
      value: summary?.average_order_value ?? 0,
      icon: CreditCard,
      color: "#f59e0b",
      bgColor: "rgba(245,158,11,0.1)",
    },
  ]

  return (
    <>
      {cards.map((card) => (
        <StatCard
          key={card.label}
          label={card.label}
          value={card.value}
          icon={card.icon}
          color={card.color}
          bgColor={card.bgColor}
          loading={loading}
        />
      ))}
    </>
  )
}