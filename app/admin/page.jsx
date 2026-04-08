"use client"

import { useEffect, useMemo, useState, useCallback, useRef } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Users,
  ShoppingCart,
  FolderKanban,
  Eye,
  MapPin,
  Package,
  Loader2,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  AlertCircle,
  BarChart3,
  Activity,
  FileText,
  Heart,
  Flame,
  MessageCircle,
  ThumbsUp,
  CheckCircle2,
  Wifi,
  UserCheck,
  PieChart as PieChartIcon,
  Clock,
} from "lucide-react"
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { supabase } from "@/lib/supabase"
import { getCurrencySymbol } from "@/lib/utils/shop-utils"
import DateRangeDropdown from "./components/DateRangeDropdown"


// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_PALETTE = [
  { color: "#6366f1" },
  { color: "#10b981" },
  { color: "#f59e0b" },
  { color: "#ef4444" },
  { color: "#8b5cf6" },
  { color: "#06b6d4" },
]

const COMPLETION_BUCKETS = [
  { label: "0%", min: 0, max: 0, color: "#e2e8f0" },
  { label: "1–10%", min: 1, max: 10, color: "#bfdbfe" },
  { label: "11–20%", min: 11, max: 20, color: "#93c5fd" },
  { label: "21–30%", min: 21, max: 30, color: "#60a5fa" },
  { label: "31–40%", min: 31, max: 40, color: "#3b82f6" },
  { label: "41–50%", min: 41, max: 50, color: "#2563eb" },
  { label: "51–60%", min: 51, max: 60, color: "#1d4ed8" },
  { label: "61–70%", min: 61, max: 70, color: "#1e40af" },
  { label: "71–80%", min: 71, max: 80, color: "#1e3a8a" },
  { label: "81–90%", min: 81, max: 90, color: "#172554" },
  { label: "91–100%", min: 91, max: 100, color: "#0f172a" },
]

// ─── Formatters ───────────────────────────────────────────────────────────────

const formatCount = (value) => Number(value || 0).toLocaleString("en-IN")

const formatCompact = (value) => {
  const n = Number(value || 0)
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toFixed(1)}Cr`
  if (n >= 100_000) return `₹${(n / 100_000).toFixed(1)}L`
  if (n >= 1_000) return `₹${(n / 1_000).toFixed(0)}K`
  return `₹${n}`
}

const formatTrendLabel = (dateStr) => {
  if (!dateStr) return "-"
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" })
  } catch {
    return dateStr
  }
}

const fmtDate = (d) => {
  if (!d) return ""
  return d.toLocaleDateString("en-GB", { month: "short", day: "numeric" })
}

// ─── useWindowWidth ───────────────────────────────────────────────────────────

function useWindowWidth() {
  const [width, setWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1280
  )
  useEffect(() => {
    const handler = () => setWidth(window.innerWidth)
    window.addEventListener("resize", handler)
    return () => window.removeEventListener("resize", handler)
  }, [])
  return width
}

// ─── Custom Chart Tooltip ─────────────────────────────────────────────────────

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-xl text-xs sm:text-sm max-w-[180px] sm:max-w-none">
      <p className="font-semibold text-slate-700 mb-1.5 truncate">{label}</p>
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full shrink-0" style={{ background: entry.color }} />
          <span className="text-slate-500">{entry.name}:</span>
          <span className="font-semibold text-slate-800">
            {entry.name === "Revenue" ? formatCompact(entry.value) : formatCount(entry.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const Skeleton = ({ className = "" }) => (
  <div className={`animate-pulse rounded-lg bg-slate-100 ${className}`} />
)

// ─── Stat Card ────────────────────────────────────────────────────────────────

const StatCard = ({ label, value, icon: Icon, color, bgColor, loading, trend }) => (
  <Card className="relative overflow-hidden border-0 shadow-sm ring-1 ring-slate-200/80 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:translate-y-0">
    <div
      className="absolute inset-0 opacity-40"
      style={{
        background: `radial-gradient(ellipse at top right, ${bgColor} 0%, transparent 70%)`,
      }}
    />
    <CardContent className="relative p-3 sm:p-4 lg:p-5">
      <div className="flex items-start justify-between gap-2">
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
              <span className={`text-[10px] sm:text-xs font-semibold ${trend >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                {Math.abs(trend)}% vs last month
              </span>
            </div>
          )}
        </div>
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

// ─── Section Header ───────────────────────────────────────────────────────────

const SectionHeader = ({ icon: Icon, title, description }) => (
  <CardHeader className="px-4 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
    <div className="flex items-center gap-2">
      <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600" />
      </div>
      <div className="min-w-0">
        <CardTitle className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
          {title}
        </CardTitle>
        {description && (
          <CardDescription className="text-[11px] sm:text-xs mt-0.5 truncate">
            {description}
          </CardDescription>
        )}
      </div>
    </div>
  </CardHeader>
)

// ─── Section Divider ─────────────────────────────────────────────────────────

const SectionDivider = ({ label }) => (
  <div className="flex items-center gap-3 py-1">
    <div className="flex-1 h-px bg-slate-200" />
    <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-widest text-slate-400 px-1 shrink-0">
      {label}
    </span>
    <div className="flex-1 h-px bg-slate-200" />
  </div>
)

// ─── Empty State ──────────────────────────────────────────────────────────────

const EmptyState = ({ message }) => (
  <div className="flex flex-col items-center justify-center py-8 sm:py-10 text-center px-4">
    <div className="mb-3 rounded-full bg-slate-100 p-2.5 sm:p-3">
      <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
    </div>
    <p className="text-xs sm:text-sm text-slate-500">{message}</p>
  </div>
)

// ─── Ranked List Item ─────────────────────────────────────────────────────────

const RankedItem = ({ index, title, barWidth, barColor, badge, badgeClass }) => (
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
    <Badge className={`shrink-0 text-[10px] sm:text-xs font-semibold whitespace-nowrap px-2 py-0.5 ${badgeClass}`}>
      {badge}
    </Badge>
  </div>
)

// ─── Completion Bar Row ───────────────────────────────────────────────────────

const CompletionBarRow = ({ bucket, count, onlineCount, total, maxCount }) => {
  const pct = total > 0 ? ((count / total) * 100).toFixed(1) : "0.0"
  const barW = maxCount > 0 ? Math.round((count / maxCount) * 100) : 0
  return (
    <div className="flex items-center gap-2 sm:gap-3 py-1.5">
      <span className="text-[10px] sm:text-xs text-slate-500 w-14 sm:w-16 shrink-0 text-right tabular-nums">
        {bucket.label}
      </span>
      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${barW}%`, background: bucket.color }}
        />
      </div>
      <span className="text-xs font-semibold text-slate-700 tabular-nums w-8 sm:w-10 text-right shrink-0">
        {formatCount(count)}
      </span>
      <span className="text-[10px] text-slate-400 tabular-nums w-10 sm:w-12 text-right shrink-0">
        {pct}%
      </span>
      <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600 w-12 sm:w-14 shrink-0">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
        {formatCount(onlineCount)}
      </span>
    </div>
  )
}

// ─── Auto Refresh Countdown ───────────────────────────────────────────────────

const AutoRefreshBadge = ({ secondsLeft }) => (
  <Badge
    variant="secondary"
    className="gap-1.5 border border-slate-200 bg-white text-slate-500 shadow-sm text-[10px] h-6 px-2 tabular-nums"
  >
    <Clock className="h-2.5 w-2.5 shrink-0" />
    Refresh in {secondsLeft}s
  </Badge>
)


// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const windowWidth = useWindowWidth()
  const isMobile = windowWidth < 640
  const isTablet = windowWidth < 1024

  // ── Date range state — null means "All time" ────────────────────────────
  // null start/end = all-time (no date filter applied)
  const [dateRange, setDateRange] = useState({
    label: "All time",
    days: null,
    start: null,
    end: null,
  })

  // Auto-refresh countdown
  const [countdown, setCountdown] = useState(30)
  const countdownRef = useRef(null)

  // ── State ───────────────────────────────────────────────────────────────────
  // Filtered stats (Orders + Registered Users)
  const [filteredStats, setFilteredStats] = useState({ totalOrders: 0, totalUsers: 0 })

  // Non-filtered / all-time stats
  const [allTimeStats, setAllTimeStats] = useState({ totalProjects: 0 })

  const [listingBreakdown, setListingBreakdown] = useState({ byStatus: [], byType: [], total: 0 })
  const [topCartProducts, setTopCartProducts] = useState([])
  const [topRegions, setTopRegions] = useState([])
  const [topCmsContent, setTopCmsContent] = useState([])
  const [cmsStats, setCmsStats] = useState({ totalViews: 0, totalLikes: 0, totalContent: 0 })
  const [revenueTrends, setRevenueTrends] = useState([])
  const [statusDistribution, setStatusDistribution] = useState([])
  const [trendingPosts, setTrendingPosts] = useState([])

  // Profile completion (always all-time / real-time)
  const [profileStats, setProfileStats] = useState({
    totalActive: 0,
    onlineCount: 0,
    avgCompletion: 0,
    buckets: [],
  })
  const [profileStatsLoading, setProfileStatsLoading] = useState(true)

  const [dashboardError, setDashboardError] = useState(null)
  const [isDashboardLoading, setIsDashboardLoading] = useState(true)

  const isFiltered = !!(dateRange.start && dateRange.end)

  // ── Filtered: Orders + Users (respects date range) ──────────────────────────
  const fetchFilteredStats = useCallback(async () => {
    let ordersQuery = supabase.from("orders").select("id", { count: "exact", head: true })
    let usersQuery = supabase.from("profiles").select("id", { count: "exact", head: true })

    if (isFiltered) {
      ordersQuery = ordersQuery
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
      usersQuery = usersQuery
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
    }

    const [ordersRes, usersRes] = await Promise.all([ordersQuery, usersQuery])
    const firstError = [ordersRes, usersRes].find((r) => r.error)
    if (firstError) throw new Error(firstError.error.message || "Failed to load stats")

    setFilteredStats({
      totalOrders: ordersRes.count ?? 0,
      totalUsers: usersRes.count ?? 0,
    })
  }, [dateRange, isFiltered])

  // ── All-time: Listings (never date-filtered) ────────────────────────────────
  const fetchAllTimeListings = useCallback(async () => {
    const { data, error } = await supabase
      .from("listings")
      .select("listing_status, listing_type")

    if (error) throw new Error(error.message || "Failed to load listings")

    const rows = data ?? []
    const statusMap = new Map()
    const typeMap = new Map()
    for (const row of rows) {
      const s = row.listing_status || "unknown"
      const t = row.listing_type || "unknown"
      statusMap.set(s, (statusMap.get(s) || 0) + 1)
      typeMap.set(t, (typeMap.get(t) || 0) + 1)
    }
    setListingBreakdown({
      byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })).sort((a, b) => b.count - a.count),
      byType: Array.from(typeMap.entries()).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
      total: rows.length,
    })
    setAllTimeStats((prev) => ({ ...prev, totalProjects: rows.length }))
  }, [])

  // ── Filtered: Cart products ─────────────────────────────────────────────────
  const fetchTopCartProducts = useCallback(async () => {
    let query = supabase
      .from("cart_items")
      .select(`listing_id, quantity, created_at, listings ( title, shop_id, shops ( shop_currency ) )`)

    if (isFiltered) {
      query = query
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
    }

    const { data, error } = await query
    if (error) throw new Error(error.message || "Failed to load cart analytics")

    const map = new Map()
    for (const row of data ?? []) {
      const id = row.listing_id
      if (!id) continue
      const prev = map.get(id) ?? {
        listingId: id,
        title: row.listings?.title || "Untitled listing",
        currency: row.listings?.shops?.shop_currency || "INR",
        quantity: 0,
      }
      prev.quantity += Number(row.quantity || 0)
      map.set(id, prev)
    }
    setTopCartProducts(Array.from(map.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 8))
  }, [dateRange, isFiltered])

  // ── Filtered: Top regions ───────────────────────────────────────────────────
  const fetchTopOrderRegions = useCallback(async () => {
    let query = supabase
      .from("sales_analytics")
      .select("delivery_region, order_number, ordered_at")
      .not("delivery_region", "is", null)

    if (isFiltered) {
      query = query
        .gte("ordered_at", dateRange.start.toISOString())
        .lte("ordered_at", dateRange.end.toISOString())
    }

    const { data, error } = await query
    if (error) throw new Error(error.message || "Failed to load regional analytics")

    const regionMap = new Map()
    for (const row of data ?? []) {
      const region = row.delivery_region?.trim()
      if (!region) continue
      if (!regionMap.has(region)) regionMap.set(region, new Set())
      if (row.order_number) regionMap.get(region).add(row.order_number)
    }
    setTopRegions(
      Array.from(regionMap.entries())
        .map(([region, set]) => ({ region, orders: set.size }))
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 8)
    )
  }, [dateRange, isFiltered])

  // ── Filtered: CMS analytics ─────────────────────────────────────────────────
  const fetchCmsAnalytics = useCallback(async () => {
    let query = supabase
      .from("cms_content")
      .select("id, title, view_count, like_count, type, status, published_at")
      .eq("status", "published")

    if (isFiltered) {
      query = query
        .gte("published_at", dateRange.start.toISOString())
        .lte("published_at", dateRange.end.toISOString())
    }

    const { data, error } = await query.order("view_count", { ascending: false })
    if (error) throw new Error(error.message || "Failed to load CMS analytics")

    const totalViews = (data ?? []).reduce((sum, row) => sum + Number(row.view_count || 0), 0)
    const totalLikes = (data ?? []).reduce((sum, row) => sum + Number(row.like_count || 0), 0)
    setCmsStats({ totalViews, totalLikes, totalContent: data?.length ?? 0 })
    setTopCmsContent(
      (data ?? []).slice(0, 8).map((item) => ({
        id: item.id,
        title: item.title || "Untitled",
        views: Number(item.view_count || 0),
        likes: Number(item.like_count || 0),
        type: item.type || "content",
        publishedAt: item.published_at,
      }))
    )
  }, [dateRange, isFiltered])

  // ── Filtered: Revenue trends ────────────────────────────────────────────────
  const fetchRevenueTrends = useCallback(async () => {
    let query = supabase
      .from("sales_analytics")
      .select("ordered_at, total_revenue, order_number")
      .eq("sale_status", "completed")

    if (isFiltered) {
      query = query
        .gte("ordered_at", dateRange.start.toISOString())
        .lte("ordered_at", dateRange.end.toISOString())
    } else {
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      query = query.gte("ordered_at", sixMonthsAgo.toISOString())
    }

    const { data, error } = await query.order("ordered_at", { ascending: true })
    if (error) throw new Error(error.message || "Failed to load revenue trends")

    const monthMap = new Map()
    const orderSet = new Map()
    for (const row of data ?? []) {
      if (!row.ordered_at) continue
      const d = new Date(row.ordered_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      if (!monthMap.has(key)) { monthMap.set(key, { period: key, total_revenue: 0 }); orderSet.set(key, new Set()) }
      monthMap.get(key).total_revenue += Number(row.total_revenue || 0)
      if (row.order_number) orderSet.get(key).add(row.order_number)
    }
    setRevenueTrends(
      Array.from(monthMap.entries()).sort(([a], [b]) => a.localeCompare(b))
        .map(([key, val]) => ({ period: key, total_revenue: val.total_revenue, orders_count: orderSet.get(key)?.size ?? 0 }))
    )
  }, [dateRange, isFiltered])

  // ── Filtered: Status distribution ──────────────────────────────────────────
  const fetchStatusDistribution = useCallback(async () => {
    let query = supabase.from("orders").select("order_status, created_at")

    if (isFiltered) {
      query = query
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
    }

    const { data, error } = await query
    if (error) throw new Error(error.message || "Failed to load order status distribution")

    const countMap = new Map()
    for (const row of data ?? []) {
      const s = row.order_status || "unknown"
      countMap.set(s, (countMap.get(s) || 0) + 1)
    }
    const total = Array.from(countMap.values()).reduce((a, b) => a + b, 0)
    setStatusDistribution(
      Array.from(countMap.entries()).map(([status, count]) => ({
        status, count, percentage: total > 0 ? (count / total) * 100 : 0,
      }))
    )
  }, [dateRange, isFiltered])

  // ── Filtered: Trending posts ────────────────────────────────────────────────
  const fetchTrendingPosts = useCallback(async () => {
    let query = supabase
      .from("posts_with_stats")
      .select(
        "id, content, media_urls, image_url, post_type, created_at, " +
        "author_name, author_avatar, author_verified, author_headline, " +
        "total_reactions, like_count, total_comments, total_views, engagement_score, tags"
      )
      .eq("is_deleted", false)
      .eq("visibility", "public")

    if (isFiltered) {
      query = query
        .gte("created_at", dateRange.start.toISOString())
        .lte("created_at", dateRange.end.toISOString())
    }

    const { data, error } = await query.order("engagement_score", { ascending: false }).limit(6)
    if (error) throw new Error(error.message || "Failed to load trending posts")

    setTrendingPosts(
      (data ?? []).map((p) => ({
        id: p.id,
        preview: (p.content || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 120),
        hasMedia: !!(p.media_urls?.length || p.image_url),
        mediaUrl: p.image_url || (Array.isArray(p.media_urls) ? p.media_urls[0] : null),
        isVideo: Array.isArray(p.media_urls) && p.media_urls[0]?.includes(".mp4"),
        authorName: p.author_name || "Anonymous",
        authorAvatar: p.author_avatar || null,
        authorVerified: p.author_verified || false,
        authorHeadline: p.author_headline || "",
        reactions: Number(p.total_reactions || 0),
        likes: Number(p.like_count || 0),
        comments: Number(p.total_comments || 0),
        views: Number(p.total_views || 0),
        engagementScore: Number(p.engagement_score || 0),
        tags: Array.isArray(p.tags) ? p.tags.slice(0, 3) : [],
        createdAt: p.created_at,
      }))
    )
  }, [dateRange, isFiltered])

  // ── Profile Stats (always real-time, no date filter) ───────────────────────
  const fetchProfileStats = useCallback(async () => {
    setProfileStatsLoading(true)
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("profile_completion_percentage, is_online")
        .eq("is_active", true)
      if (error) throw new Error(error.message)

      const rows = data ?? []
      const total = rows.length
      const onlineCount = rows.filter((r) => r.is_online === true).length
      const avgCompletion = total > 0
        ? Math.round(rows.reduce((s, r) => s + Number(r.profile_completion_percentage || 0), 0) / total)
        : 0

      const buckets = COMPLETION_BUCKETS.map((b) => ({ ...b, count: 0, onlineCount: 0 }))
      for (const row of rows) {
        const n = Number(row.profile_completion_percentage || 0)
        const idx = COMPLETION_BUCKETS.findIndex((b) => n >= b.min && n <= b.max)
        if (idx >= 0) {
          buckets[idx].count++
          if (row.is_online === true) buckets[idx].onlineCount++
        }
      }

      setProfileStats({ totalActive: total, onlineCount, avgCompletion, buckets })
    } catch (err) {
      console.error("[Profile Stats] Error:", err)
    } finally {
      setProfileStatsLoading(false)
    }
  }, [])

  // ── Master load: runs all fetches ───────────────────────────────────────────
  const loadDashboard = useCallback(async () => {
    setIsDashboardLoading(true)
    setDashboardError(null)
    try {
      await Promise.all([
        fetchFilteredStats(),
        fetchAllTimeListings(),
        fetchTopCartProducts(),
        fetchTopOrderRegions(),
        fetchRevenueTrends(),
        fetchStatusDistribution(),
        fetchCmsAnalytics(),
        fetchTrendingPosts(),
        fetchProfileStats(),
      ])
    } catch (err) {
      console.error("[Dashboard] Load error:", err)
      setDashboardError(err?.message || "Failed to load dashboard data")
    } finally {
      setIsDashboardLoading(false)
    }
  }, [
    fetchFilteredStats,
    fetchAllTimeListings,
    fetchTopCartProducts,
    fetchTopOrderRegions,
    fetchRevenueTrends,
    fetchStatusDistribution,
    fetchCmsAnalytics,
    fetchTrendingPosts,
    fetchProfileStats,
  ])

  // Reload on date range change
  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  // ── 30s Auto-refresh: ALL data ──────────────────────────────────────────────
  useEffect(() => {
    setCountdown(30)
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Trigger full reload and reset
          loadDashboard()
          return 30
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(countdownRef.current)
  }, [loadDashboard])

  // ── Derived Data ────────────────────────────────────────────────────────────
  const revenueChartData = useMemo(
    () => (revenueTrends || []).map((row) => ({
      period: formatTrendLabel(row.period + "-01"),
      revenue: Number(row.total_revenue || 0),
      orders: Number(row.orders_count || 0),
    })),
    [revenueTrends]
  )

  const statusChartData = useMemo(
    () => (statusDistribution || [])
      .map((d) => ({
        status: (d.status || "").replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        count: Number(d.count || 0),
        percentage: Number(d.percentage || 0),
      }))
      .sort((a, b) => b.count - a.count),
    [statusDistribution]
  )

  const totalStatusCount = useMemo(
    () => statusChartData.reduce((acc, cur) => acc + cur.count, 0),
    [statusChartData]
  )

  const maxBucketCount = useMemo(
    () => Math.max(...(profileStats.buckets.map((b) => b.count)), 1),
    [profileStats.buckets]
  )

  // ── Config ──────────────────────────────────────────────────────────────────
  const isAnyLoading = isDashboardLoading

  const LISTING_STATUS_META = {
    active: { label: "Active", color: "#10b981", bg: "rgba(16,185,129,0.12)", dot: "bg-emerald-400" },
    draft: { label: "Draft", color: "#94a3b8", bg: "rgba(148,163,184,0.12)", dot: "bg-slate-400" },
    paused: { label: "Paused", color: "#f59e0b", bg: "rgba(245,158,11,0.12)", dot: "bg-amber-400" },
    sold_out: { label: "Sold Out", color: "#ef4444", bg: "rgba(239,68,68,0.12)", dot: "bg-red-400" },
    archived: { label: "Archived", color: "#8b5cf6", bg: "rgba(139,92,246,0.12)", dot: "bg-violet-400" },
  }
  const LISTING_TYPE_META = {
    physical: { label: "Physical", icon: "📦", color: "#6366f1" },
    digital: { label: "Digital", icon: "💾", color: "#8b5cf6" },
    service: { label: "Service", icon: "⚡", color: "#06b6d4" },
  }

  const areaH = isMobile ? 200 : isTablet ? 240 : 290
  const donutH = isMobile ? 155 : 185
  const barH = isMobile ? 210 : isTablet ? 240 : 265

  const regionData = isMobile ? topRegions.slice(0, 5) : topRegions

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50/60">
      <div className="mx-auto w-full max-w-screen-2xl px-3 py-4 sm:px-4 sm:py-5 md:px-6 md:py-6 space-y-4 sm:space-y-5 lg:space-y-6">

        {/* ── Page Header ── */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg sm:text-xl lg:text-2xl font-bold tracking-tight text-slate-900">
              Admin Dashboard
            </h1>
            <div className="flex items-center gap-2 flex-wrap mt-2">
              <DateRangeDropdown
                value={dateRange}
                onChange={(range) => setDateRange(range)}
                // Pass an "All time" option as first item
                extraOptions={[{ label: "All time", days: null, start: null, end: null }]}
              />
              {isFiltered ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 select-none">
                  <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                  {dateRange.days === 1
                    ? fmtDate(dateRange.end)
                    : `${fmtDate(dateRange.start)} — ${fmtDate(dateRange.end)}`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-500 font-medium select-none">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  All time
                </span>
              )}
            </div>
            <p className="mt-1 text-xs sm:text-sm text-slate-500">
              Platform overview — orders, users, revenue, CMS &amp; regional insights
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <AutoRefreshBadge secondsLeft={countdown} />
            {isAnyLoading && (
              <Badge variant="secondary" className="gap-1.5 border border-slate-200 bg-white text-slate-600 shadow-sm text-xs h-7 px-2.5">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span className="hidden sm:inline">Syncing…</span>
              </Badge>
            )}
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 text-xs h-8 px-3"
              onClick={() => { setCountdown(30); loadDashboard() }}
              disabled={isAnyLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isAnyLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* ── Error Banner ── */}
        {dashboardError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3 py-3 sm:px-4">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-medium text-red-700">Failed to load dashboard</p>
              <p className="mt-0.5 text-[11px] sm:text-xs text-red-600 break-words">{dashboardError}</p>
            </div>
            <Button size="sm" variant="ghost" className="shrink-0 text-red-600 hover:bg-red-100 text-xs h-7 px-2" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* ══ SECTION: DATE-FILTERED DATA ══════════════════════════════════════ */}
        {/* ════════════════════════════════════════════════════════════════════ */}

        <SectionDivider label={isFiltered ? `Filtered — ${dateRange.label}` : "All Time Overview"} />

        {/* ── Filtered Stat Cards (Orders + Users) ── */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2">
          <StatCard
            label={isFiltered ? `Total Orders (${dateRange.label})` : "Total Orders"}
            value={filteredStats.totalOrders}
            icon={ShoppingCart}
            color="#6366f1"
            bgColor="rgba(99,102,241,0.1)"
            loading={isDashboardLoading}
          />
          <StatCard
            label={isFiltered ? `Registered Users (${dateRange.label})` : "Registered Users"}
            value={filteredStats.totalUsers}
            icon={Users}
            color="#10b981"
            bgColor="rgba(16,185,129,0.1)"
            loading={isDashboardLoading}
          />
        </div>

        {/* ── Filtered: Active Users + Profile Completion ── */}
        <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
          <div className="xl:col-span-1 grid grid-cols-1 gap-3 content-start">
            <StatCard
              label={isFiltered ? `Active Users (${dateRange.label})` : "Active Users (All Time)"}
              value={profileStats.totalActive}
              icon={Users}
              color="#6366f1"
              bgColor="rgba(99,102,241,0.1)"
              loading={profileStatsLoading}
            />
            <StatCard
              label="Online Right Now"
              value={profileStats.onlineCount}
              icon={Wifi}
              color="#10b981"
              bgColor="rgba(16,185,129,0.1)"
              loading={profileStatsLoading}
            />
            <StatCard
              label="Avg Profile Completion"
              value={profileStats.avgCompletion}
              icon={UserCheck}
              color="#f59e0b"
              bgColor="rgba(245,158,11,0.1)"
              loading={profileStatsLoading}
            />
          </div>

          <Card className="xl:col-span-2 border-0 shadow-sm ring-1 ring-slate-200/80">
            <div className="flex items-center justify-between px-4 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                  <PieChartIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600" />
                </div>
                <div>
                  <p className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                    Profile Completion Distribution
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">
                    Users grouped by completion % — green shows online count per range
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 gap-1.5 border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 text-xs h-8 px-3"
                onClick={fetchProfileStats}
                disabled={profileStatsLoading}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${profileStatsLoading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
            </div>
            <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
              {profileStatsLoading ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-7 w-full" />)}
                </div>
              ) : profileStats.buckets.length === 0 ? (
                <EmptyState message="No profile data available." />
              ) : (
                <>
                  <div className="flex items-center gap-2 sm:gap-3 mb-2 pb-2 border-b border-slate-100">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 w-14 sm:w-16 shrink-0 text-right">Range</span>
                    <span className="flex-1" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 w-8 sm:w-10 text-right shrink-0">Users</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 w-10 sm:w-12 text-right shrink-0">Share</span>
                    <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-500 w-12 sm:w-14 shrink-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                      Online
                    </span>
                  </div>
                  {profileStats.buckets.map((bucket) => (
                    <CompletionBarRow
                      key={bucket.label}
                      bucket={bucket}
                      count={bucket.count}
                      onlineCount={bucket.onlineCount}
                      total={profileStats.totalActive}
                      maxCount={maxBucketCount}
                    />
                  ))}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Revenue + Status (filtered) ── */}
        <div className="grid gap-4 sm:gap-5 xl:grid-cols-3">
          <Card className="xl:col-span-2 border-0 shadow-sm ring-1 ring-slate-200/80">
            <SectionHeader icon={Activity} title="Sales & Revenue Trend" description="Monthly revenue and order volume from sales_analytics" />
            <CardContent className="px-2 pb-4 sm:px-4 sm:pb-5 lg:px-5 lg:pb-6">
              {isDashboardLoading ? (
                <Skeleton className="w-full rounded-lg" style={{ height: areaH }} />
              ) : revenueChartData.length === 0 ? (
                <EmptyState message="No revenue data available for the selected period." />
              ) : (
                <ResponsiveContainer width="100%" height={areaH}>
                  <AreaChart data={revenueChartData} margin={{ top: 5, right: 4, left: 0, bottom: 0 }}>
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
                    <XAxis dataKey="period" tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} interval={isMobile ? 1 : 0} />
                    <YAxis yAxisId="left" tickFormatter={formatCompact} tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={isMobile ? 38 : 50} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={isMobile ? 26 : 32} />
                    <Tooltip content={<ChartTooltip />} />
                    <Legend wrapperStyle={{ fontSize: isMobile ? 10 : 12, paddingTop: 10 }} iconType="circle" iconSize={7} />
                    <Area yAxisId="left" type="monotone" dataKey="revenue" stroke="#6366f1" strokeWidth={2.5} fill="url(#gradRevenue)" name="Revenue" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                    <Area yAxisId="right" type="monotone" dataKey="orders" stroke="#10b981" strokeWidth={2} fill="url(#gradOrders)" name="Orders" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
            <SectionHeader icon={BarChart3} title="Order Status" description="Distribution by lifecycle stage" />
            <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
              {isDashboardLoading ? (
                <Skeleton className="w-full rounded-lg" style={{ height: donutH + 90 }} />
              ) : statusChartData.length === 0 ? (
                <EmptyState message="No order status data found for the selected period." />
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={donutH}>
                    <PieChart>
                      <Pie data={statusChartData} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={isMobile ? 38 : 50} outerRadius={isMobile ? 64 : 80} paddingAngle={3} strokeWidth={0}>
                        {statusChartData.map((_, i) => (
                          <Cell key={`cell-${i}`} fill={STATUS_PALETTE[i % STATUS_PALETTE.length].color} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null
                          const d = payload[0].payload
                          return (
                            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs sm:text-sm">
                              <p className="font-semibold text-slate-800">{d.status}</p>
                              <p className="text-slate-500">{formatCount(d.count)} ({d.percentage.toFixed(1)}%)</p>
                            </div>
                          )
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-2 space-y-1.5">
                    {statusChartData.map((d, i) => (
                      <div key={d.status} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full shrink-0" style={{ background: STATUS_PALETTE[i % STATUS_PALETTE.length].color }} />
                          <span className="text-[10px] sm:text-xs text-slate-600 truncate capitalize">{d.status}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="h-1.5 w-12 sm:w-16 rounded-full bg-slate-100 overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${(d.count / (totalStatusCount || 1)) * 100}%`, background: STATUS_PALETTE[i % STATUS_PALETTE.length].color }} />
                          </div>
                          <span className="text-[10px] sm:text-xs font-semibold text-slate-700 w-6 sm:w-8 text-right tabular-nums">{formatCount(d.count)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── CMS + Cart (filtered) ── */}
        <div className="grid gap-4 sm:gap-5 md:grid-cols-2">
          <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
            <SectionHeader icon={Eye} title="Top CMS Content" description="Most viewed published content" />
            <CardContent className="px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5">
              {isDashboardLoading ? (
                <div className="space-y-2.5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
              ) : topCmsContent.length === 0 ? (
                <EmptyState message="No published CMS content found for the selected period." />
              ) : (
                <div className="space-y-0.5">
                  {topCmsContent.slice(0, 5).map((content, index) => {
                    const maxViews = topCmsContent[0]?.views || 1
                    return (
                      <RankedItem
                        key={content.id}
                        index={index}
                        title={content.title}
                        barWidth={(content.views / maxViews) * 100}
                        barColor="#818cf8"
                        badge={`${formatCount(content.views)} views · ${formatCount(content.likes)} ♥`}
                        badgeClass="border border-slate-200 bg-white text-slate-600 hover:bg-white"
                      />
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
            <CardContent className="px-3 pb-3 sm:px-4 sm:pb-4 lg:px-5 lg:pb-5">
              <div className="flex items-center justify-between mb-4">
                <SectionHeader icon={Package} title="Most Added to Cart" description="Products with highest cart volume" />
                <Button size="sm" variant="outline" className="gap-1.5 border-slate-200 bg-white text-slate-600 shadow-sm hover:bg-slate-50 text-xs h-8 px-3" onClick={fetchTopCartProducts} disabled={isAnyLoading}>
                  <RefreshCw className={`h-3.5 w-3.5 ${isAnyLoading ? "animate-spin" : ""}`} />
                  Refresh
                </Button>
              </div>
              {isDashboardLoading ? (
                <div className="space-y-2.5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-11 w-full" />)}</div>
              ) : topCartProducts.length === 0 ? (
                <EmptyState message="No cart activity recorded for the selected period." />
              ) : (
                <div className="space-y-0.5">
                  {topCartProducts.slice(0, 5).map((item, index) => {
                    const maxQty = topCartProducts[0]?.quantity || 1
                    return (
                      <RankedItem
                        key={item.listingId}
                        index={index}
                        title={item.title}
                        barWidth={(item.quantity / maxQty) * 100}
                        barColor="#a78bfa"
                        badge={`${formatCount(item.quantity)} in carts`}
                        badgeClass="bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-50"
                      />
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Trending Posts (filtered) ── */}
        <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
          <SectionHeader icon={Flame} title="Trending Posts" description="Top 6 posts by engagement score from the community" />
          <CardContent className="px-3 pb-4 sm:px-4 sm:pb-5 lg:px-5 lg:pb-6">
            {isDashboardLoading ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-xl" />)}
              </div>
            ) : trendingPosts.length === 0 ? (
              <EmptyState message="No trending posts found for the selected period." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {trendingPosts.map((post, i) => (
                  <div key={post.id} className="group relative flex flex-col gap-2.5 rounded-xl border border-slate-100 bg-white p-3 transition-all hover:shadow-md hover:-translate-y-0.5 hover:border-slate-200">
                    <div className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-orange-50 text-[10px] font-bold text-orange-500 ring-1 ring-orange-100">
                      {i + 1}
                    </div>
                    <div className="flex items-center gap-2 pr-6">
                      {post.authorAvatar ? (
                        <img src={post.authorAvatar} alt={post.authorName} className="h-7 w-7 rounded-full object-cover shrink-0 ring-1 ring-slate-200" onError={(e) => { e.target.style.display = "none" }} />
                      ) : (
                        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 shrink-0 flex items-center justify-center text-[10px] font-bold text-white">
                          {post.authorName?.[0]?.toUpperCase() || "?"}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <p className="truncate text-[11px] font-semibold text-slate-800">{post.authorName}</p>
                          {post.authorVerified && <CheckCircle2 className="h-3 w-3 shrink-0 text-blue-500" />}
                        </div>
                        {post.authorHeadline && <p className="truncate text-[10px] text-slate-400">{post.authorHeadline}</p>}
                      </div>
                    </div>
                    <p className="text-[11px] sm:text-xs leading-relaxed text-slate-600 line-clamp-3 flex-1">
                      {post.preview || <span className="italic text-slate-400">No text content</span>}
                    </p>
                    {post.hasMedia && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 ring-1 ring-slate-100">
                          {post.isVideo ? "🎥 Video" : "🖼 Media"}
                        </span>
                      </div>
                    )}
                    {post.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {post.tags.map((tag) => (
                          <span key={tag} className="rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium text-violet-600">#{tag}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-3 border-t border-slate-50 pt-2 mt-auto">
                      <div className="flex items-center gap-1 text-[10px] text-slate-500">
                        <ThumbsUp className="h-3 w-3 text-indigo-400" />
                        <span className="font-semibold tabular-nums">{formatCount(post.reactions)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500">
                        <MessageCircle className="h-3 w-3 text-emerald-400" />
                        <span className="font-semibold tabular-nums">{formatCount(post.comments)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-500">
                        <Eye className="h-3 w-3 text-amber-400" />
                        <span className="font-semibold tabular-nums">{formatCount(post.views)}</span>
                      </div>
                      <div className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-orange-500">
                        <Flame className="h-3 w-3" />
                        {post.engagementScore}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* ── Regions Bar Chart (filtered) ── */}
        <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
          <SectionHeader icon={MapPin} title="Top Order Regions" description="Geographic distribution of placed orders (from sales_analytics)" />
          <CardContent className="px-1 pb-4 sm:px-3 sm:pb-5 lg:px-5 lg:pb-6">
            {isDashboardLoading ? (
              <Skeleton className="w-full rounded-lg" style={{ height: barH }} />
            ) : topRegions.length === 0 ? (
              <EmptyState message="No regional order data available for the selected period." />
            ) : (
              <ResponsiveContainer width="100%" height={barH}>
                <BarChart data={regionData} margin={{ top: 5, right: 4, left: 0, bottom: isMobile ? 24 : 0 }}>
                  <defs>
                    <linearGradient id="gradBar" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={1} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="region" tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} angle={isMobile ? -30 : 0} textAnchor={isMobile ? "end" : "middle"} interval={0} />
                  <YAxis tick={{ fontSize: isMobile ? 9 : 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={isMobile ? 26 : 34} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-lg text-xs sm:text-sm">
                          <p className="font-semibold text-slate-800">{label}</p>
                          <p className="text-slate-500">{formatCount(payload[0].value)} orders</p>
                        </div>
                      )
                    }}
                  />
                  <Bar dataKey="orders" fill="url(#gradBar)" name="Orders" radius={[5, 5, 0, 0]} maxBarSize={isMobile ? 32 : 52} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* ══ SECTION: NON-FILTERABLE / ALL-TIME DATA (always below) ══════════ */}
        {/* ════════════════════════════════════════════════════════════════════ */}

        <SectionDivider label="All Time — Not Affected by Filter" />

        {/* ── CMS Stats Row (all-time, no filter) ── */}
        <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-3">
          <StatCard label="Published Content (All Time)" value={cmsStats.totalContent} icon={FileText} color="#06b6d4" bgColor="rgba(6,182,212,0.1)" loading={isDashboardLoading} />
          <StatCard label="Total CMS Views (All Time)" value={cmsStats.totalViews} icon={Eye} color="#6366f1" bgColor="rgba(99,102,241,0.1)" loading={isDashboardLoading} />
          <StatCard label="Total CMS Likes (All Time)" value={cmsStats.totalLikes} icon={Heart} color="#ef4444" bgColor="rgba(239,68,68,0.1)" loading={isDashboardLoading} />
        </div>

        {/* ── Listings Breakdown (all-time) ── */}
        <Card className="border-0 shadow-sm ring-1 ring-slate-200/80">
          <div className="flex items-center justify-between px-4 pt-4 pb-3 sm:px-5 sm:pt-5 sm:pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                <FolderKanban className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">Total Listings (All Time)</p>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5">Breakdown by status &amp; type — not affected by date filter</p>
              </div>
            </div>
            {isDashboardLoading ? (
              <Skeleton className="h-8 w-16 rounded-lg" />
            ) : (
              <div className="flex flex-col items-end">
                <span className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
                  {formatCount(listingBreakdown.total)}
                </span>
                <span className="text-[10px] text-slate-400 uppercase tracking-wider">total</span>
              </div>
            )}
          </div>
          <CardContent className="px-4 pb-4 sm:px-5 sm:pb-5">
            {isDashboardLoading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-28 w-full rounded-xl" />
                <Skeleton className="h-28 w-full rounded-xl" />
              </div>
            ) : listingBreakdown.total === 0 ? (
              <EmptyState message="No listings found." />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-2">By Status</p>
                  {(["active", "draft", "paused", "sold_out", "archived"]).map((statusKey) => {
                    const found = listingBreakdown.byStatus.find(s => s.status === statusKey)
                    const count = found?.count ?? 0
                    const meta = LISTING_STATUS_META[statusKey] || { label: statusKey, color: "#94a3b8", bg: "rgba(148,163,184,0.1)", dot: "bg-slate-400" }
                    const pct = listingBreakdown.total > 0 ? (count / listingBreakdown.total) * 100 : 0
                    return (
                      <div key={statusKey} className="flex items-center gap-2.5">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                        <span className="text-xs text-slate-600 w-16 shrink-0">{meta.label}</span>
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: meta.color }} />
                        </div>
                        <span className="text-[10px] font-bold tabular-nums px-1.5 py-0.5 rounded-md min-w-[2.5rem] text-center" style={{ background: meta.bg, color: meta.color }}>
                          {formatCount(count)}
                        </span>
                      </div>
                    )
                  })}
                </div>

                <div className="space-y-3">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 mb-2">By Type</p>
                  {(["physical", "digital", "service"]).map((typeKey) => {
                    const found = listingBreakdown.byType.find(t => t.type === typeKey)
                    const count = found?.count ?? 0
                    const meta = LISTING_TYPE_META[typeKey] || { label: typeKey, icon: "📋", color: "#94a3b8" }
                    const pct = listingBreakdown.total > 0 ? (count / listingBreakdown.total) * 100 : 0
                    return (
                      <div key={typeKey} className="flex items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100">
                        <span className="text-base shrink-0">{meta.icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs font-medium text-slate-700">{meta.label}</span>
                            <span className="text-[10px] font-bold tabular-nums" style={{ color: meta.color }}>{formatCount(count)}</span>
                          </div>
                          <div className="h-1 w-full rounded-full bg-slate-200 overflow-hidden">
                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: meta.color }} />
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 tabular-nums shrink-0">{pct.toFixed(0)}%</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  )
}