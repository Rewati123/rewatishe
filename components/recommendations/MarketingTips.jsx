"use client"

import { useState, useEffect } from 'react'
import { 
  TrendingUp, DollarSign, Users, Mail, Share2, Target, 
  BarChart3, MessageCircle, Star, Calendar, Gift, Zap 
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import preAIRecommendationService from '@/lib/services/pre-ai-recommendation-service'

// Helper functions - module level for use in all components
const getTipIcon = (type) => {
  const icons = {
    content_marketing: <MessageCircle className="h-5 w-5 text-blue-600" />,
    email_marketing: <Mail className="h-5 w-5 text-green-600" />,
    social_media: <Share2 className="h-5 w-5 text-purple-600" />,
    influencer_collaboration: <Users className="h-5 w-5 text-pink-600" />,
    customer_retention: <Star className="h-5 w-5 text-yellow-600" />,
    sales_optimization: <TrendingUp className="h-5 w-5 text-red-600" />,
    loyalty_program: <Gift className="h-5 w-5 text-orange-600" />,
    pricing_strategy: <DollarSign className="h-5 w-5 text-green-500" />,
    seasonal_marketing: <Calendar className="h-5 w-5 text-blue-500" />,
    consistent_posting: <Share2 className="h-5 w-5 text-purple-600" />,
    user_generated_content: <MessageCircle className="h-5 w-5 text-blue-600" />,
    follow_up_emails: <Mail className="h-5 w-5 text-green-600" />,
    ab_test_prices: <DollarSign className="h-5 w-5 text-green-500" />,
    optimize_checkout: <TrendingUp className="h-5 w-5 text-red-600" />
  }
  return icons[type] || <Target className="h-5 w-5 text-gray-600" />
}

const getDifficultyColor = (difficulty) => {
  switch (difficulty?.toLowerCase()) {
    case 'easy': return 'bg-green-100 text-green-800'
    case 'medium': return 'bg-yellow-100 text-yellow-800'
    case 'hard': return 'bg-red-100 text-red-800'
    default: return 'bg-gray-100 text-gray-800'
  }
}

const getROIColor = (roi) => {
  const numericROI = parseInt(roi)
  if (numericROI >= 500) return 'text-green-600'
  if (numericROI >= 200) return 'text-blue-600'
  return 'text-gray-600'
}

const MarketingTips = ({
  shopProfile = {},
  salesData = {},
  variant = "dashboard", // dashboard, widget, detailed
  className = ""
}) => {
  const [marketingTips, setMarketingTips] = useState([])
  const [appliedTips, setAppliedTips] = useState(new Set())

  useEffect(() => {
    const result = preAIRecommendationService.getMarketingTips(shopProfile, salesData)
    setMarketingTips(result.tips || [])
  }, []) // Empty dependency array - only run once on mount

  const handleApplyTip = (tip, index) => {
    setAppliedTips(prev => new Set([...prev, index]))
    
    // Handle specific tip actions
    switch (tip.type) {
      case 'social_media_post':
        // Open social media composer
        break
      case 'email_campaign':
        // Open email marketing tool
        break
      case 'content_creation':
        // Open content creator
        break
      default:
        break
    }
  }


  if (marketingTips.length === 0) return null

  // Widget variant for dashboard
  if (variant === "widget") {
    const topTips = marketingTips.slice(0, 3)
    
    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Marketing Boost
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {topTips.map((tip, index) => (
            <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 flex-1">
                  {getTipIcon(tip.type)}
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-gray-900">{tip.title}</h4>
                    <p className="text-xs text-gray-600 mt-1">{tip.description}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="secondary" className="text-xs">
                        {tip.difficulty}
                      </Badge>
                      {tip.expectedROI && (
                        <span className={`text-xs font-medium ${getROIColor(tip.expectedROI)}`}>
                          {tip.expectedROI} ROI
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={appliedTips.has(index) ? "secondary" : "outline"}
                  onClick={() => handleApplyTip(tip, index)}
                  disabled={appliedTips.has(index)}
                >
                  {appliedTips.has(index) ? '✓' : 'Try'}
                </Button>
              </div>
            </div>
          ))}
          
          {marketingTips.length > 3 && (
            <Button variant="ghost" className="w-full text-sm">
              View All Tips ({marketingTips.length})
            </Button>
          )}
        </CardContent>
      </Card>
    )
  }

  // Detailed view with categories
  if (variant === "detailed") {
    const categorizedTips = marketingTips.reduce((categories, tip) => {
      const category = tip.type
      if (!categories[category]) categories[category] = []
      categories[category].push(tip)
      return categories
    }, {})

    const categoryLabels = {
      content_marketing: 'Content Marketing',
      email_marketing: 'Email Marketing',
      social_media: 'Social Media',
      influencer_collaboration: 'Influencer Marketing',
      customer_retention: 'Customer Retention',
      sales_optimization: 'Sales Optimization',
      consistent_posting: 'Social Media',
      user_generated_content: 'Content Marketing',
      loyalty_program: 'Customer Loyalty',
      follow_up_emails: 'Email Marketing',
      ab_test_prices: 'Pricing Strategy',
      optimize_checkout: 'Conversion Optimization'
    }

    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-blue-600" />
            Marketing Strategy Center
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={Object.keys(categorizedTips)[0]} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {Object.keys(categorizedTips).slice(0, 3).map((category) => (
                <TabsTrigger key={category} value={category} className="text-xs">
                  {categoryLabels[category] || category.replace('_', ' ')}
                </TabsTrigger>
              ))}
            </TabsList>
            
            {Object.entries(categorizedTips).slice(0, 3).map(([category, tips]) => (
              <TabsContent key={category} value={category} className="mt-4">
                <div className="space-y-4">
                  {tips.map((tip, index) => (
                    <MarketingTipCard
                      key={index}
                      tip={tip}
                      onApply={() => handleApplyTip(tip, index)}
                      isApplied={appliedTips.has(index)}
                    />
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>
    )
  }

  // Dashboard variant (default)
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-blue-600" />
          Marketing Recommendations
          <Badge variant="secondary">{marketingTips.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {marketingTips.slice(0, 5).map((tip, index) => (
          <MarketingTipCard
            key={index}
            tip={tip}
            onApply={() => handleApplyTip(tip, index)}
            isApplied={appliedTips.has(index)}
          />
        ))}
      </CardContent>
    </Card>
  )
}

// Individual marketing tip card component
const MarketingTipCard = ({ tip, onApply, isApplied = false }) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="border rounded-lg p-4 space-y-3 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1">
          <div className="flex items-center gap-2">
            {getTipIcon(tip.type)}
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-gray-900">{tip.title}</h3>
            <p className="text-sm text-gray-600 mt-1">{tip.description}</p>
            
            <div className="flex items-center gap-3 mt-2">
              {tip.expectedROI && (
                <div className="flex items-center gap-1">
                  <BarChart3 className="h-3 w-3 text-green-600" />
                  <span className="text-xs font-medium text-green-600">
                    {tip.expectedROI} ROI
                  </span>
                </div>
              )}
              
              {tip.difficulty && (
                <Badge variant="outline" className={`text-xs ${getDifficultyColor(tip.difficulty)}`}>
                  {tip.difficulty}
                </Badge>
              )}
              
              {tip.timeframe && (
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-gray-500" />
                  <span className="text-xs text-gray-600">{tip.timeframe}</span>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={isApplied ? "secondary" : "default"}
            onClick={onApply}
            disabled={isApplied}
          >
            {isApplied ? 'Applied' : 'Try This'}
          </Button>
          
          {tip.tactics && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? 'Less' : 'Details'}
            </Button>
          )}
        </div>
      </div>
      
      {expanded && tip.tactics && (
        <div className="bg-gray-50 rounded p-3 space-y-2">
          <h4 className="text-sm font-medium text-gray-900">Action Steps:</h4>
          <ul className="space-y-1">
            {tip.tactics.map((tactic, index) => (
              <li key={index} className="text-sm text-gray-700 flex items-start gap-2">
                <Zap className="h-3 w-3 text-blue-600 mt-0.5 flex-shrink-0" />
                <span>{tactic}</span>
              </li>
            ))}
          </ul>
          
          {(tip.platforms || tip.expectedROI || tip.timeframe) && (
            <div className="pt-2 border-t border-gray-200 flex gap-4 text-xs text-gray-600">
              {tip.platforms && (
                <div>
                  <span className="font-medium">Platforms: </span>
                  {tip.platforms.join(', ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Quick wins component for immediate actions
export const QuickMarketingWins = ({ shopProfile = {}, onActionClick = null }) => {
  const quickWins = [
    {
      title: 'Update shop description',
      description: 'Add keywords to improve search ranking',
      action: 'edit_shop_description',
      impact: 'High',
      effort: 'Low',
      icon: <MessageCircle className="h-4 w-4 text-blue-600" />
    },
    {
      title: 'Add social media links',
      description: 'Connect your Instagram and Facebook',
      action: 'add_social_links',
      impact: 'Medium',
      effort: 'Low',
      icon: <Share2 className="h-4 w-4 text-purple-600" />
    },
    {
      title: 'Set up email collection',
      description: 'Start building your customer email list',
      action: 'setup_email_collection',
      impact: 'High',
      effort: 'Medium',
      icon: <Mail className="h-4 w-4 text-green-600" />
    },
    {
      title: 'Create first promotion',
      description: 'Offer 10% discount to new customers',
      action: 'create_promotion',
      impact: 'High',
      effort: 'Medium',
      icon: <Gift className="h-4 w-4 text-orange-600" />
    }
  ]

  return (
    <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4 border border-green-200">
      <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
        <Zap className="h-5 w-5 text-green-600" />
        Quick Marketing Wins
      </h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {quickWins.map((win, index) => (
          <div
            key={index}
            className="bg-white rounded border border-gray-200 p-3 cursor-pointer hover:shadow-sm transition-shadow"
            onClick={() => onActionClick?.(win)}
          >
            <div className="flex items-start gap-2">
              {win.icon}
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">{win.title}</div>
                <div className="text-xs text-gray-600 mt-1">{win.description}</div>
                <div className="flex gap-2 mt-2">
                  <Badge variant={win.impact === 'High' ? 'default' : 'secondary'} className="text-xs">
                    {win.impact} Impact
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {win.effort} Effort
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default MarketingTips
