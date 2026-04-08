"use client"

import { ArrowLeft, Shield } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useRouter } from "next/navigation"
import useSettingsStore from "@/stores/settings-store"

export default function AccountPrivacy() {
  const router = useRouter()
  const { privacy, updatePrivacySettings } = useSettingsStore()

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Data privacy</h1>
            <p className="text-gray-600">Control how we use your data</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Shield className="w-5 h-5" />
              <span>Privacy preferences</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Analytics</p>
                <p className="text-sm text-gray-600">Help improve our services</p>
              </div>
              <Switch 
                checked={privacy.analytics} 
                onCheckedChange={(value) => updatePrivacySettings({ analytics: value })} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Personalization</p>
                <p className="text-sm text-gray-600">Personalize your experience</p>
              </div>
              <Switch 
                checked={privacy.personalization} 
                onCheckedChange={(value) => updatePrivacySettings({ personalization: value })} 
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}