"use client"

import { useState, useEffect } from 'react'
import { Bell, Mail, MessageSquare, ShoppingBag, Tag, Package, Megaphone, Save, Loader2 } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import useRealtimeShopNotificationStore from '@/stores/realtime-shop-notification-store'
import useAuthStore from '@/stores/authStore'

/**
 * Customer Notification Preferences Component
 * Allows customers to manage their shop notification preferences
 */
export default function CustomerNotificationPreferences({ className = '' }) {
  const { user } = useAuthStore()
  const {
    customerPreferences,
    customerPreferencesLoaded,
    loading,
    error,
    loadCustomerPreferences,
    updateCustomerPreferences,
    clearError
  } = useRealtimeShopNotificationStore()

  const [localPreferences, setLocalPreferences] = useState(null)
  const [hasChanges, setHasChanges] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  // Load preferences on mount
  useEffect(() => {
    if (user?.id && !customerPreferencesLoaded) {
      loadCustomerPreferences(user.id)
    }
  }, [user?.id, customerPreferencesLoaded, loadCustomerPreferences])

  // Update local state when preferences load
  useEffect(() => {
    if (customerPreferences) {
      setLocalPreferences({ ...customerPreferences })
      setHasChanges(false)
    }
  }, [customerPreferences])

  // Clear success message after 3 seconds
  useEffect(() => {
    if (saveSuccess) {
      const timer = setTimeout(() => setSaveSuccess(false), 3000)
      return () => clearTimeout(timer)
    }
  }, [saveSuccess])

  const handlePreferenceChange = (category, key, value) => {
    if (!localPreferences) return

    const updatedPreferences = {
      ...localPreferences,
      [key]: value
    }

    setLocalPreferences(updatedPreferences)
    setHasChanges(JSON.stringify(updatedPreferences) !== JSON.stringify(customerPreferences))
  }

  const handleSavePreferences = async () => {
    if (!user?.id || !localPreferences || !hasChanges) return

    setSaving(true)
    clearError()

    try {
      const result = await updateCustomerPreferences(user.id, localPreferences)
      
      if (result.success) {
        setHasChanges(false)
        setSaveSuccess(true)
      }
    } catch (error) {
      console.error('Failed to save preferences:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleResetPreferences = () => {
    if (customerPreferences) {
      setLocalPreferences({ ...customerPreferences })
      setHasChanges(false)
    }
  }

  if (loading && !customerPreferencesLoaded) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Shop Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="ml-2">Loading preferences...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!localPreferences) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Shop Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            Unable to load notification preferences
          </div>
        </CardContent>
      </Card>
    )
  }

  const contentPreferences = [
    {
      key: 'new_products',
      title: 'New Products',
      description: 'Get notified when shops you follow add new products',
      icon: ShoppingBag
    },
    {
      key: 'discounts',
      title: 'Discounts & Sales',
      description: 'Receive alerts about special offers and discounts',
      icon: Tag
    },
    {
      key: 'stock_updates',
      title: 'Back in Stock',
      description: 'Know when out-of-stock items become available again',
      icon: Package
    },
    {
      key: 'shop_updates',
      title: 'Shop Announcements',
      description: 'Get updates and announcements from followed shops',
      icon: Megaphone
    }
  ]

  const deliveryPreferences = [
    {
      key: 'push',
      title: 'Push Notifications',
      description: 'Instant notifications in your browser or app',
      icon: Bell
    },
    {
      key: 'email',
      title: 'Email Notifications',
      description: 'Receive notifications via email',
      icon: Mail
    },
    {
      key: 'sms',
      title: 'SMS Notifications',
      description: 'Get text messages for important updates',
      icon: MessageSquare
    }
  ]

  return (
    <div className={`space-y-6 ${className}`}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Shop Notification Preferences
          </CardTitle>
          <CardDescription>
            Customize which notifications you receive from shops you follow
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Error Alert */}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Success Alert */}
          {saveSuccess && (
            <Alert className="border-green-200 bg-green-50">
              <AlertDescription className="text-green-800">
                Your notification preferences have been saved successfully!
              </AlertDescription>
            </Alert>
          )}

          {/* Content Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">What to notify me about</h3>
            <div className="space-y-4">
              {contentPreferences.map((pref) => {
                const Icon = pref.icon
                return (
                  <div key={pref.key} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-start gap-3">
                      <Icon className="w-5 h-5 mt-0.5 text-gray-600" />
                      <div>
                        <Label htmlFor={pref.key} className="text-sm font-medium cursor-pointer">
                          {pref.title}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1">{pref.description}</p>
                      </div>
                    </div>
                    <Switch
                      id={pref.key}
                      checked={localPreferences[pref.key] || false}
                      onCheckedChange={(checked) => 
                        handlePreferenceChange('content', pref.key, checked)
                      }
                    />
                  </div>
                )
              })}
            </div>
          </div>

          <Separator />

          {/* Delivery Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">How to notify me</h3>
            <div className="space-y-4">
              {deliveryPreferences.map((pref) => {
                const Icon = pref.icon
                return (
                  <div key={pref.key} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-start gap-3">
                      <Icon className="w-5 h-5 mt-0.5 text-gray-600" />
                      <div>
                        <Label htmlFor={pref.key} className="text-sm font-medium cursor-pointer">
                          {pref.title}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1">{pref.description}</p>
                      </div>
                    </div>
                    <Switch
                      id={pref.key}
                      checked={localPreferences[pref.key] || false}
                      onCheckedChange={(checked) => 
                        handlePreferenceChange('delivery', pref.key, checked)
                      }
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-4">
            <Button
              onClick={handleSavePreferences}
              disabled={!hasChanges || saving}
              className="flex items-center gap-2"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving ? 'Saving...' : 'Save Preferences'}
            </Button>
            
            {hasChanges && (
              <Button
                variant="outline"
                onClick={handleResetPreferences}
                disabled={saving}
              >
                Reset Changes
              </Button>
            )}
          </div>

          {/* Info Section */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-medium text-blue-900 mb-2">About Shop Notifications</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• You'll only receive notifications from shops you follow</li>
              <li>• You can unfollow shops anytime to stop notifications</li>
              <li>• Push notifications require browser permission</li>
              <li>• Email and SMS notifications may have different frequencies</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Compact Notification Preferences Toggle - For settings pages
 */
export function CompactNotificationPreferences({ className = '' }) {
  const { user } = useAuthStore()
  const {
    customerPreferences,
    customerPreferencesLoaded,
    loadCustomerPreferences,
    updateCustomerPreferences
  } = useRealtimeShopNotificationStore()

  const [localEnabled, setLocalEnabled] = useState(false)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    if (user?.id && !customerPreferencesLoaded) {
      loadCustomerPreferences(user.id)
    }
  }, [user?.id, customerPreferencesLoaded, loadCustomerPreferences])

  useEffect(() => {
    if (customerPreferences) {
      // Consider enabled if any notification type is enabled
      const isEnabled = Object.values(customerPreferences).some(value => value === true)
      setLocalEnabled(isEnabled)
    }
  }, [customerPreferences])

  const handleToggleNotifications = async (enabled) => {
    if (!user?.id || !customerPreferences) return

    setUpdating(true)

    try {
      // Enable/disable all notification types
      const updatedPreferences = {
        ...customerPreferences,
        new_products: enabled,
        discounts: enabled,
        stock_updates: enabled,
        shop_updates: enabled
      }

      const result = await updateCustomerPreferences(user.id, updatedPreferences)
      
      if (result.success) {
        setLocalEnabled(enabled)
      }
    } catch (error) {
      console.error('Failed to update notifications:', error)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className={`flex items-center justify-between ${className}`}>
      <div>
        <Label htmlFor="shop-notifications" className="text-sm font-medium">
          Shop Notifications
        </Label>
        <p className="text-sm text-gray-600">
          Receive updates from shops you follow
        </p>
      </div>
      <Switch
        id="shop-notifications"
        checked={localEnabled}
        onCheckedChange={handleToggleNotifications}
        disabled={updating || !customerPreferencesLoaded}
      />
    </div>
  )
}
