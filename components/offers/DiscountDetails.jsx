/**
 * DiscountDetails Component
 * Detailed view of a discount with analytics and usage history
 */

import { useState, useEffect } from 'react'
import {
  Edit2, Trash2, TrendingUp, Calendar,
  Package, Percent, Clock, Eye, EyeOff,
  BarChart, RefreshCw, Award, Lock, Gift
} from 'lucide-react'
import useDiscountStore from '@/stores/orders/discountStore'
import useShopStore from '@/stores/shopStore'
import { getCurrentShopUtils } from '@/lib/utils/currentShopUtils'

import { formatDiscountDisplay } from '@/lib/utils/orders/discountUtils'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function DiscountDetails({ 
  discount,
  shopId,
  onEdit,
  onBack 
}) {
  const { currentShop } = useShopStore()
  const shopUtils = getCurrentShopUtils(currentShop)
  const currency = shopUtils.currencySymbol
  
  const [activeTab, setActiveTab] = useState('overview') // 'overview' | 'analytics' | 'usage'
  const [isActive, setIsActive] = useState(discount?.is_active)

  const {
    deleteDiscountProfile,
    updateDiscountProfile,
    getDiscountUsageHistory,
    getDiscountAnalytics,
    usageHistory,
    analytics,
    isFetchingUsageHistory,
    isFetchingAnalytics,
    isUpdatingDiscount
  } = useDiscountStore()

  useEffect(() => {
    // keep local isActive in sync if parent passes a new discount prop
    setIsActive(discount?.is_active)

    if (activeTab === 'analytics') {
      loadAnalytics()
    } else if (activeTab === 'history') {
      loadUsageHistory()
    }
  }, [activeTab, discount.id])

  const loadAnalytics = () => {
    getDiscountAnalytics?.(shopId, {
      discount_id: discount.id
    })
  }

  const loadUsageHistory = () => {
    getDiscountUsageHistory?.(discount.id, {
      page: 1,
      limit: 50
    })
  }

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this discount? This action cannot be undone.')) {
      const result = await deleteDiscountProfile(discount.id)
      if (result.success) {
        onBack?.()
      }
    }
  }

  const toggleActive = async () => {
    // optimistic UI update
    const newState = !isActive
    setIsActive(newState)

    try {
      const result = await updateDiscountProfile?.(discount.id, {
        is_active: newState
      })

      // if the store method returns a result with success flag, revert on failure
      if (result && result.success === false) {
        setIsActive(!newState)
      }
    } catch (err) {
      // revert on error
      setIsActive(!newState)
      console.error('Failed to update discount active state', err)
    }
  }

  const displayInfo = formatDiscountDisplay(discount, 0, currency)

  // Calculate usage percentage
  const usagePercentage = discount.max_uses_total 
    ? (discount.total_uses / discount.max_uses_total) * 100 
    : 0

  // Check if expired
  const isExpired = discount.valid_until && new Date(discount.valid_until) < new Date()
  const isScheduled = new Date(discount.valid_from) > new Date()
  const isEventDiscount = discount.source === 'event'
  const saleEvent = discount.event_offers?.sale_events

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{discount.discount_name}</h1>
              {isActive ? (
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                  Active
                </span>
              ) : (
                <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-medium">
                  Inactive
                </span>
              )}
              {isExpired && (
                <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                  Expired
                </span>
              )}
              {isScheduled && (
                <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                  Scheduled
                </span>
              )}
              {isEventDiscount && (
                <span className="px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium flex items-center gap-1">
                  <Award className="w-3.5 h-3.5" />
                  Sale Event
                </span>
              )}
            </div>
            {isEventDiscount && saleEvent && (
              <p className="text-sm text-amber-700 flex items-center gap-1 mb-3">
                <Award className="w-4 h-4" />
                Part of: <span className="font-semibold ml-1">{saleEvent.event_name}</span>
              </p>
            )}

            {discount.description && (
              <p className="text-gray-600 mb-4">{discount.description}</p>
            )}

            {discount.discount_code && (
              <div className="inline-flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-lg">
                <span className="text-sm text-gray-600">Code:</span>
                <code className="text-lg font-mono font-bold text-gray-900">
                  {discount.discount_code}
                </code>
              </div>
            )}
          </div>

          <TooltipProvider>
            <div className="flex gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className={isEventDiscount ? 'cursor-not-allowed' : ''}>
                    <button
                      onClick={isEventDiscount ? undefined : toggleActive}
                      disabled={isUpdatingDiscount || isEventDiscount}
                      className={`px-4 py-2 border border-gray-300 rounded-lg flex items-center gap-2 ${
                        isEventDiscount ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      {isActive ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      {isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </span>
                </TooltipTrigger>
                {isEventDiscount && (
                  <TooltipContent>
                    <p className="max-w-xs text-xs">This is a Sale Event discount. You cannot update or delete it after enrolling in the offer.</p>
                  </TooltipContent>
                )}
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className={isEventDiscount ? 'cursor-not-allowed' : ''}>
                    <button
                      onClick={isEventDiscount ? undefined : () => onEdit?.(discount)}
                      disabled={isEventDiscount}
                      className={`px-4 py-2 border border-gray-300 rounded-lg flex items-center gap-2 ${
                        isEventDiscount ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'hover:bg-gray-50'
                      }`}
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </button>
                  </span>
                </TooltipTrigger>
                {isEventDiscount && (
                  <TooltipContent>
                    <p className="max-w-xs text-xs">This is a Sale Event discount. You cannot update or delete it after enrolling in the offer.</p>
                  </TooltipContent>
                )}
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className={isEventDiscount ? 'cursor-not-allowed' : ''}>
                    <button
                      onClick={isEventDiscount ? undefined : handleDelete}
                      disabled={isEventDiscount}
                      className={`px-4 py-2 rounded-lg flex items-center gap-2 ${
                        isEventDiscount
                          ? 'bg-red-200 text-red-400 cursor-not-allowed opacity-60'
                          : 'bg-red-600 hover:bg-red-700 text-white'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </span>
                </TooltipTrigger>
                {isEventDiscount && (
                  <TooltipContent>
                    <p className="max-w-xs text-xs">This is a Sale Event discount. You cannot update or delete it after enrolling in the offer.</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </div>
          </TooltipProvider>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Discount Value</span>
            <Percent className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{displayInfo.display_value}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Total Uses</span>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{discount.total_uses || 0}</p>
          {discount.max_uses_total && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                <span>{usagePercentage.toFixed(0)}% used</span>
                <span>{discount.max_uses_total} limit</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Applies To</span>
            <Package className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-xl font-bold text-gray-900 capitalize">
            {discount.applies_to.replace('_', ' ')}
          </p>
          <p className="text-sm text-gray-500 mt-1">{discount.discount_type}</p>
        </div>

        <div className="bg-white rounded-lg shadow-sm p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Validity Period</span>
            <Calendar className="w-5 h-5 text-orange-500" />
          </div>
          <p className="text-sm text-gray-900">
            {new Date(discount.valid_from).toLocaleDateString()}
          </p>
          <p className="text-sm text-gray-500">
            to {discount.valid_until 
              ? new Date(discount.valid_until).toLocaleDateString()
              : 'No expiry'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm">
        <div className="border-b">
          <nav className="flex gap-8 px-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-4 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`py-4 border-b-2 font-medium text-sm ${
                activeTab === 'analytics'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Analytics
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-4 border-b-2 font-medium text-sm ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              Usage History
            </button>
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Configuration */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm text-gray-600">Discount Type</dt>
                      <dd className="text-sm font-medium text-gray-900 capitalize">
                        {discount.discount_type.replace('_', ' ')}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-gray-600">Discount Value</dt>
                      <dd className="text-sm font-medium text-gray-900">
                        {displayInfo.display_value}
                      </dd>
                    </div>
                    {discount.max_discount_amount && (
                      <div>
                        <dt className="text-sm text-gray-600">Maximum Discount</dt>
                        <dd className="text-sm font-medium text-gray-900">
                          {currency}{discount.max_discount_amount}
                        </dd>
                      </div>
                    )}
                    {discount.min_order_amount && (
                      <div>
                        <dt className="text-sm text-gray-600">Minimum Order</dt>
                        <dd className="text-sm font-medium text-gray-900">
                          {currency}{discount.min_order_amount}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                {/* Usage Limits */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Usage Limits</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm text-gray-600">Total Uses Allowed</dt>
                      <dd className="text-sm font-medium text-gray-900">
                        {discount.max_uses_total || 'Unlimited'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-gray-600">Uses Per Customer</dt>
                      <dd className="text-sm font-medium text-gray-900">
                        {discount.max_uses_per_customer}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-gray-600">Eligible Customers</dt>
                      <dd className="text-sm font-medium text-gray-900">
                        {discount.eligible_user_types?.join(', ') || 'All'}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Restrictions */}
              {(discount.eligible_categories?.length > 0 || discount.eligible_listings?.length > 0) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Restrictions</h3>
                  {discount.eligible_categories?.length > 0 && (
                    <div className="mb-3">
                      <p className="text-sm text-gray-600 mb-2">Eligible Categories:</p>
                      <div className="flex flex-wrap gap-2">
                        {discount.eligible_categories.map((cat, idx) => (
                          <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                            {cat}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {discount.eligible_listings?.length > 0 && (
                    <div>
                      <p className="text-sm text-gray-600 mb-2">Eligible Listings:</p>
                      <p className="text-sm text-gray-900">{discount.eligible_listings.length} products</p>
                    </div>
                  )}
                </div>
              )}

              {/* BOGO Configuration */}
              {discount.discount_type === 'bogo' && discount.bogo_rule && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    <Gift className="h-5 w-5 text-purple-600" />
                    BOGO Configuration
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h4 className="text-sm font-semibold text-blue-800 mb-3 flex items-center gap-2">
                        <Package className="h-4 w-4" />
                        Buy Products
                      </h4>
                      <dl className="space-y-2">
                        <div>
                          <dt className="text-xs text-blue-600">Products</dt>
                          <dd className="text-sm font-medium text-blue-900">
                            {discount.bogo_rule.buy_listing_ids?.length || 0} product(s)
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-blue-600">Quantity Required</dt>
                          <dd className="text-sm font-medium text-blue-900">
                            {discount.bogo_rule.buy_quantity}
                          </dd>
                        </div>
                      </dl>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <h4 className="text-sm font-semibold text-green-800 mb-3 flex items-center gap-2">
                        <Gift className="h-4 w-4" />
                        Get Products
                      </h4>
                      <dl className="space-y-2">
                        <div>
                          <dt className="text-xs text-green-600">Products</dt>
                          <dd className="text-sm font-medium text-green-900">
                            {discount.bogo_rule.get_listing_ids?.length || 0} product(s)
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-green-600">Quantity Given</dt>
                          <dd className="text-sm font-medium text-green-900">
                            {discount.bogo_rule.get_quantity}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-green-600">Discount</dt>
                          <dd className="text-sm font-medium text-green-900">
                            {discount.bogo_rule.get_discount_type === 'free' || discount.bogo_rule.get_discount_value === 100
                              ? 'FREE (100% off)'
                              : `${discount.bogo_rule.get_discount_value}% off`}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Analytics Tab */}
          {activeTab === 'analytics' && (
            <div>
              {isFetchingAnalytics ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                  <span className="ml-2 text-gray-600">Loading analytics...</span>
                </div>
              ) : analytics ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-sm text-blue-600 mb-1">Total Discount Amount</p>
                      <p className="text-2xl font-bold text-blue-900">
                        {currency}{analytics.overview?.total_discount_amount?.toFixed(2) || 0}
                      </p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4">
                      <p className="text-sm text-green-600 mb-1">Unique Customers</p>
                      <p className="text-2xl font-bold text-green-900">
                        {analytics.overview?.unique_customers || 0}
                      </p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4">
                      <p className="text-sm text-purple-600 mb-1">Unique Orders</p>
                      <p className="text-2xl font-bold text-purple-900">
                        {analytics.overview?.unique_orders || 0}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <BarChart className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No analytics data available</p>
                </div>
              )}
            </div>
          )}

          {/* Usage History Tab */}
          {activeTab === 'history' && (
            <div>
              {isFetchingUsageHistory ? (
                <div className="flex items-center justify-center py-12">
                  <RefreshCw className="w-6 h-6 animate-spin text-gray-400" />
                  <span className="ml-2 text-gray-600">Loading history...</span>
                </div>
              ) : usageHistory?.usage_history?.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Order
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Customer
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Amount Saved
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                          Date
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {usageHistory.usage_history.map((usage) => (
                        <tr key={usage.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">
                            {usage.order_items?.orders?.order_number || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            {usage.order_items?.orders?.user_id?.substring(0, 8) || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600">
                            {currency}{usage.discount_amount}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {new Date(usage.applied_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <Clock className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>No usage history yet</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
