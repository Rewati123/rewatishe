"use client"

import { useState } from "react"
import { ArrowLeft, Crown, Check, X } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

export default function ManagePremium() {
  const router = useRouter()
  const [currentPlan] = useState("premium")

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "$0",
      period: "forever",
      features: [
        "Basic profile",
        "Limited connections",
        "Standard support"
      ],
      current: currentPlan === "free"
    },
    {
      id: "premium",
      name: "Premium",
      price: "$29.99",
      period: "month",
      features: [
        "Enhanced profile",
        "Unlimited connections",
        "Priority support",
        "Advanced analytics",
        "InMail messages"
      ],
      current: currentPlan === "premium"
    },
    {
      id: "business",
      name: "Business",
      price: "$59.99",
      period: "month",
      features: [
        "Everything in Premium",
        "Business insights",
        "Team management",
        "Advanced search filters",
        "Bulk messaging"
      ],
      current: currentPlan === "business"
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Manage premium</h1>
            <p className="text-gray-600">View and manage your premium subscription</p>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Crown className="w-5 h-5 text-yellow-500" />
                <span>Current subscription</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Premium Plan</h3>
                  <p className="text-gray-600">$29.99/month • Renews on March 15, 2024</p>
                </div>
                <Badge className="bg-green-100 text-green-800">Active</Badge>
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="text-xl font-semibold mb-4">Available plans</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <Card key={plan.id} className={`relative ${plan.current ? 'ring-2 ring-pink-500' : ''}`}>
                  {plan.current && (
                    <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-pink-500">
                      Current Plan
                    </Badge>
                  )}
                  <CardHeader className="text-center">
                    <CardTitle>{plan.name}</CardTitle>
                    <div className="text-3xl font-bold">
                      {plan.price}
                      <span className="text-sm font-normal text-gray-600">/{plan.period}</span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 mb-6">
                      {plan.features.map((feature, index) => (
                        <li key={index} className="flex items-center space-x-2">
                          <Check className="w-4 h-4 text-green-500" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button 
                      className="w-full" 
                      variant={plan.current ? "outline" : "default"}
                      disabled={plan.current}
                    >
                      {plan.current ? "Current Plan" : "Upgrade"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Billing information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span>Payment method</span>
                  <span className="text-gray-600">•••• •••• •••• 1234</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Next billing date</span>
                  <span className="text-gray-600">March 15, 2024</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Amount</span>
                  <span className="font-semibold">$29.99</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Cancel subscription</p>
                  <p className="text-sm text-gray-600">You'll lose access to premium features</p>
                </div>
                <Button variant="destructive" size="sm">
                  Cancel Plan
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}