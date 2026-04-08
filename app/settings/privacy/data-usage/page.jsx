"use client"

import { useState } from "react"
import { ArrowLeft, Shield, Database, Eye } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useRouter } from "next/navigation"

export default function DataUsageSettings() {
  const router = useRouter()
  const [dataSettings, setDataSettings] = useState({
    analytics: true,
    personalization: true,
    advertising: false,
    research: false
  })

  const updateSetting = (key, value) => {
    setDataSettings(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">How SHEconomy uses your data</h1>
            <p className="text-gray-600">Control how we collect and use your information</p>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Database className="w-5 h-5" />
                <span>Data collection preferences</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Analytics and performance</p>
                  <p className="text-sm text-gray-600">Help us improve our services by sharing usage data</p>
                </div>
                <Switch 
                  checked={dataSettings.analytics} 
                  onCheckedChange={(value) => updateSetting('analytics', value)} 
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Personalization</p>
                  <p className="text-sm text-gray-600">Use your data to personalize your experience</p>
                </div>
                <Switch 
                  checked={dataSettings.personalization} 
                  onCheckedChange={(value) => updateSetting('personalization', value)} 
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Advertising</p>
                  <p className="text-sm text-gray-600">Show you relevant ads based on your activity</p>
                </div>
                <Switch 
                  checked={dataSettings.advertising} 
                  onCheckedChange={(value) => updateSetting('advertising', value)} 
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Research and development</p>
                  <p className="text-sm text-gray-600">Use anonymized data for product research</p>
                </div>
                <Switch 
                  checked={dataSettings.research} 
                  onCheckedChange={(value) => updateSetting('research', value)} 
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Data transparency</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button variant="outline" className="w-full justify-start">
                <Eye className="w-4 h-4 mr-2" />
                View data we've collected about you
              </Button>
              <Button variant="outline" className="w-full justify-start">
                <Shield className="w-4 h-4 mr-2" />
                Download your data
              </Button>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button>Save Preferences</Button>
          </div>
        </div>
      </div>
    </div>
  )
}