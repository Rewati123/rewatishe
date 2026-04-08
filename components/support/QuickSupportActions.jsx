'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MessageCircle, Package, CreditCard, RefreshCw, AlertTriangle, CheckCircle } from 'lucide-react'
import useSupportStore from '@/stores/support/support-store'
import { useAuth } from '@/hooks/useAuth'

export default function QuickSupportActions({ userType = 'customer' }) {
  const { setOpen, initializeChat, sendMessage } = useSupportStore()
  const { user } = useAuth()
  const [loading, setLoading] = useState(null)

  const quickActions = {
    customer: [
      {
        id: 'order-status',
        title: 'Check Order Status',
        description: 'Track your recent orders',
        icon: Package,
        query: 'I need help checking the status of my recent order',
        color: 'blue'
      },
      {
        id: 'payment-issue',
        title: 'Payment Problem',
        description: 'Issues with payments or refunds',
        icon: CreditCard,
        query: 'I have a payment or billing issue that needs help',
        color: 'red'
      },
      {
        id: 'return-item',
        title: 'Return/Exchange',
        description: 'Return or exchange an item',
        icon: RefreshCw,
        query: 'I need help returning or exchanging an item I purchased',
        color: 'green'
      },
      {
        id: 'account-help',
        title: 'Account Issues',
        description: 'Login, verification, or profile help',
        icon: AlertTriangle,
        query: 'I need help with my account, login, or verification',
        color: 'yellow'
      }
    ],
    vendor: [
      {
        id: 'inventory-help',
        title: 'Inventory Management',
        description: 'Help with stock and listings',
        icon: Package,
        query: 'I need help managing my inventory and product listings',
        color: 'blue'
      },
      {
        id: 'order-fulfillment',
        title: 'Order Fulfillment',
        description: 'Processing and shipping orders',
        icon: CheckCircle,
        query: 'I need guidance on processing and fulfilling customer orders',
        color: 'green'
      },
      {
        id: 'marketing-tips',
        title: 'Marketing Advice',
        description: 'Grow your business',
        icon: MessageCircle,
        query: 'I need marketing advice and tips to grow my business on the platform',
        color: 'purple'
      },
      {
        id: 'payment-setup',
        title: 'Payment Setup',
        description: 'Configure payment methods',
        icon: CreditCard,
        query: 'I need help setting up payment methods and understanding payouts',
        color: 'red'
      }
    ]
  }

  const handleQuickAction = async (action) => {
    setLoading(action.id)
    
    try {
      // Initialize chat with user type
      initializeChat(userType)
      
      // Send the predefined query
      await sendMessage(action.query, user?.id, { quickAction: action.id })
      
      // Open the chat
      setOpen(true)
    } catch (error) {
      console.error('Error with quick action:', error)
    } finally {
      setLoading(null)
    }
  }

  const getIconColor = (color) => {
    const colors = {
      blue: 'text-blue-600 bg-blue-100',
      red: 'text-red-600 bg-red-100',
      green: 'text-green-600 bg-green-100',
      yellow: 'text-yellow-600 bg-yellow-100',
      purple: 'text-purple-600 bg-purple-100'
    }
    return colors[color] || colors.blue
  }

  const actions = quickActions[userType] || quickActions.customer

  return (
    <Card className="w-full">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
          <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          Quick Support
          <Badge variant="outline" className="text-xs">{userType}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 sm:space-y-4">
        <div className="grid grid-cols-1 gap-2 sm:gap-3">
          {actions.map((action) => {
            const Icon = action.icon
            const isLoading = loading === action.id
            
            return (
              <Button
                key={action.id}
                variant="outline"
                className="h-auto p-3 sm:p-4 flex items-center space-x-3 hover:border-pink-300 hover:bg-pink-50 transition-colors"
                onClick={() => handleQuickAction(action)}
                disabled={isLoading}
              >
                <div className={`p-1.5 sm:p-2 rounded-lg flex-shrink-0 ${getIconColor(action.color)}`}>
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <h4 className="font-medium text-xs sm:text-sm truncate">{action.title}</h4>
                  <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{action.description}</p>
                </div>
                {isLoading && (
                  <div className="w-4 h-4 border-2 border-pink-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                )}
              </Button>
            )
          })}
        </div>
        
        <div className="pt-3 sm:pt-4 border-t">
          <Button
            variant="ghost"
            className="w-full text-xs sm:text-sm text-gray-600 hover:text-pink-600 h-8 sm:h-9"
            onClick={() => {
              initializeChat(userType)
              setOpen(true)
            }}
          >
            <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-2" />
            Start Custom Chat
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}