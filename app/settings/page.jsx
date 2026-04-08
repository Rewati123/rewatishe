"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { 
  User, 
  Bell, 
  Shield, 
  Eye, 
  Globe, 
  CreditCard, 
  Download,
  Trash2,
  ChevronRight,
  Settings as SettingsIcon
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

const settingsCategories = [
  {
    id: "account",
    title: "Account preferences",
    description: "Sign in & security, data privacy",
    icon: User,
    items: [
      { title: "Sign in & security", description: "Manage your login info, password, and security settings", href: "/settings/account/security" },
      { title: "Visibility", description: "Control how others see you and your activity on SHEconomy", href: "/settings/account/visibility" },
      { title: "Data privacy", description: "Control how we use your data to personalize your experience", href: "/settings/account/privacy" }
    ]
  },
  {
    id: "communications",
    title: "Communications",
    description: "Email, phone, and push notifications",
    icon: Bell,
    items: [
      { title: "Email notifications", description: "Choose what updates you receive via email", href: "/settings/communications/email" },
      { title: "Push notifications", description: "Manage notifications on your devices", href: "/settings/communications/push" },
      { title: "SMS notifications", description: "Get updates via text message", href: "/settings/communications/sms" }
    ]
  },
  {
    id: "privacy",
    title: "Data privacy",
    description: "Control your data and privacy settings",
    icon: Shield,
    items: [
      { title: "How SHEconomy uses your data", description: "Learn about data collection and usage", href: "/settings/privacy/data-usage" },
      { title: "Job seeking preferences", description: "Control how recruiters can find you", href: "/settings/privacy/job-seeking" },
      { title: "Advertising preferences", description: "Manage how ads are personalized for you", href: "/settings/privacy/advertising" }
    ]
  },
  {
    id: "public-profile",
    title: "Public profile & network",
    description: "Edit your public profile, manage your network",
    icon: Globe,
    items: [
      { title: "Edit public profile", description: "Update your profile information", href: "/settings/public-profile/edit" },
      { title: "Profile visibility", description: "Choose who can see your profile", href: "/settings/public-profile/visibility" },
      { title: "Connections", description: "Manage your professional network", href: "/settings/public-profile/connections" }
    ]
  },
  {
    id: "premium",
    title: "Premium subscription",
    description: "Manage your premium features and billing",
    icon: CreditCard,
    items: [
      { title: "Manage premium", description: "View and manage your premium subscription", href: "/settings/premium/manage" },
      { title: "Billing history", description: "View your payment history and invoices", href: "/settings/premium/billing" },
      { title: "Cancel subscription", description: "End your premium membership", href: "/settings/premium/cancel" }
    ]
  }
]

const accountActions = [
  {
    title: "Get a copy of your data",
    description: "Download your personal data",
    icon: Download,
    action: "download",
    variant: "outline"
  },
  {
    title: "Close your account",
    description: "Permanently delete your SHEconomy account",
    icon: Trash2,
    action: "delete",
    variant: "destructive"
  }
]

export default function SettingsPage() {
  const router = useRouter()

  const handleAction = (action) => {
    switch (action) {
      case "download":
        console.log("Download data requested")
        break
      case "delete":
        console.log("Account deletion requested")
        break
    }
  }

  const handleNavigate = (href) => {
    router.push(href)
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <SettingsIcon className="w-8 h-8 text-pink-600" />
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          </div>
          <p className="text-gray-600">Manage your account settings and preferences</p>
        </div>

        <div className="space-y-6">
          {settingsCategories.map((category) => {
            const Icon = category.icon
            return (
              <Card key={category.id} className="hover:shadow-md transition-shadow overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start space-x-4">
                    <div className="p-2 bg-pink-100 rounded-lg flex-shrink-0">
                      <Icon className="w-6 h-6 text-pink-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-xl text-gray-900 break-words word-wrap overflow-wrap">{category.title}</CardTitle>
                      <p className="text-gray-600 mt-1 break-words word-wrap overflow-wrap">{category.description}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {category.items.map((item, index) => (
                      <div key={index}>
                        <Button
                          variant="ghost"
                          className="w-full justify-between h-auto p-4 text-left hover:bg-gray-50 overflow-hidden"
                          onClick={() => handleNavigate(item.href)}
                        >
                          <div className="flex-1 min-w-0 pr-4">
                            <div className="font-medium text-gray-900 break-words word-wrap overflow-wrap">{item.title}</div>
                            <div className="text-sm text-gray-600 mt-1 break-words word-wrap overflow-wrap">{item.description}</div>
                          </div>
                          <ChevronRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        </Button>
                        {index < category.items.length - 1 && <Separator />}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-xl text-gray-900">Account management</CardTitle>
            <p className="text-gray-600">Manage your account data and settings</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {accountActions.map((action, index) => {
                const Icon = action.icon
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between p-4 hover:bg-gray-50 rounded-lg overflow-hidden">
                      <div className="flex items-center space-x-4 flex-1 min-w-0">
                        <div className={`p-2 rounded-lg flex-shrink-0 ${
                          action.variant === 'destructive' ? 'bg-red-100' : 'bg-blue-100'
                        }`}>
                          <Icon className={`w-5 h-5 ${
                            action.variant === 'destructive' ? 'text-red-600' : 'text-blue-600'
                          }`} />
                        </div>
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="font-medium text-gray-900 break-words word-wrap overflow-wrap">{action.title}</div>
                          <div className="text-sm text-gray-600 break-words word-wrap overflow-wrap">{action.description}</div>
                        </div>
                      </div>
                      <Button
                        variant={action.variant}
                        size="sm"
                        className="flex-shrink-0"
                        onClick={() => handleAction(action.action)}
                      >
                        {action.action === 'download' ? 'Download' : 'Delete'}
                      </Button>
                    </div>
                    {index < accountActions.length - 1 && <Separator />}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="mt-8">
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Need help?</h3>
              <p className="text-gray-600 mb-4">
                Visit our Help Center for answers to common questions and support.
              </p>
              <Button variant="outline">Visit Help Center</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
