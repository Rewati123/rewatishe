'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  TrendingUp, 
  Users, 
  Eye, 
  ShoppingCart, 
  MapPin, 
  Star,
  BarChart3,
  RefreshCw
} from 'lucide-react'
import { supabase } from '@/lib/supabase'

export default function AIRankingDashboard() {
  const [stats, setStats] = useState({
    totalInteractions: 0,
    totalUsers: 0,
    topProducts: [],
    topCategories: [],
    locationStats: [],
    recentActivity: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    setLoading(true)
    try {
      const [
        interactionsResult,
        usersResult,
        topProductsResult,
        categoriesResult,
        activityResult
      ] = await Promise.all([
        // Total interactions
        supabase
          .from('user_interactions')
          .select('id', { count: 'exact', head: true }),
        
        // Active users
        supabase
          .from('user_preferences')
          .select('user_id', { count: 'exact', head: true }),
        
        // Top products by interactions
        supabase
          .from('product_analytics')
          .select(`
            listing_id, total_views, total_clicks, purchases,
            listings (title, price, category)
          `)
          .order('total_views', { ascending: false })
          .limit(10),
        
        // Top categories
        supabase.rpc('get_category_interaction_stats', { limit_count: 10 }),
        
        // Recent activity
        supabase
          .from('user_interactions')
          .select(`
            id, interaction_type, created_at,
            listings (title, category)
          `)
          .order('created_at', { ascending: false })
          .limit(20)
      ])

      setStats({
        totalInteractions: interactionsResult.count || 0,
        totalUsers: usersResult.count || 0,
        topProducts: topProductsResult.data || [],
        topCategories: categoriesResult.data || [],
        recentActivity: activityResult.data || []
      })

    } catch (error) {
      console.error('Dashboard loading error:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  const getInteractionIcon = (type) => {
    switch (type) {
      case 'view': return <Eye className="w-4 h-4" />
      case 'click': return <TrendingUp className="w-4 h-4" />
      case 'add_to_cart': return <ShoppingCart className="w-4 h-4" />
      case 'purchase': return <Star className="w-4 h-4" />
      default: return <BarChart3 className="w-4 h-4" />
    }
  }

  const getInteractionColor = (type) => {
    switch (type) {
      case 'view': return 'bg-blue-100 text-blue-800'
      case 'click': return 'bg-green-100 text-green-800'
      case 'add_to_cart': return 'bg-yellow-100 text-yellow-800'
      case 'purchase': return 'bg-purple-100 text-purple-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded mb-2" />
                <div className="h-8 bg-gray-200 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI Ranking Dashboard</h1>
        <Button onClick={loadDashboardData} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Interactions</p>
                <p className="text-2xl font-bold">{formatNumber(stats.totalInteractions)}</p>
              </div>
              <BarChart3 className="w-8 h-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Users</p>
                <p className="text-2xl font-bold">{formatNumber(stats.totalUsers)}</p>
              </div>
              <Users className="w-8 h-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Top Products</p>
                <p className="text-2xl font-bold">{stats.topProducts.length}</p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Categories</p>
                <p className="text-2xl font-bold">{stats.topCategories.length}</p>
              </div>
              <MapPin className="w-8 h-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <Card>
          <CardHeader>
            <CardTitle>Top Performing Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.topProducts.slice(0, 5).map((product, index) => (
                <div key={product.listing_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <p className="font-medium text-sm line-clamp-1">
                      {product.listings?.title || 'Unknown Product'}
                    </p>
                    <p className="text-xs text-gray-600">
                      {product.listings?.category} • ₹{product.listings?.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatNumber(product.total_views)} views</p>
                    <p className="text-xs text-gray-600">{product.purchases} purchases</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {stats.recentActivity.slice(0, 8).map((activity) => (
                <div key={activity.id} className="flex items-center gap-3 p-2">
                  <Badge variant="outline" className={getInteractionColor(activity.interaction_type)}>
                    {getInteractionIcon(activity.interaction_type)}
                    <span className="ml-1 capitalize">{activity.interaction_type}</span>
                  </Badge>
                  <div className="flex-1">
                    <p className="text-sm line-clamp-1">
                      {activity.listings?.title || 'Unknown Product'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(activity.created_at).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Categories */}
      {stats.topCategories.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Popular Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.topCategories.slice(0, 8).map((category, index) => (
                <div key={index} className="text-center p-4 bg-gray-50 rounded-lg">
                  <p className="font-medium text-sm">{category.category}</p>
                  <p className="text-xs text-gray-600 mt-1">
                    {formatNumber(category.interaction_count)} interactions
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}