"use client"

import { useState } from "react"
import { ArrowLeft, Eye, Users, Globe, Lock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRouter } from "next/navigation"

export default function VisibilitySettings() {
  const router = useRouter()
  const [profileVisibility, setProfileVisibility] = useState("public")
  const [showActivity, setShowActivity] = useState(true)
  const [showConnections, setShowConnections] = useState(true)

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Visibility</h1>
            <p className="text-gray-600">Control how others see you and your activity</p>
          </div>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Profile visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Who can see your profile</label>
                <Select value={profileVisibility} onValueChange={setProfileVisibility}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">
                      <div className="flex items-center space-x-2">
                        <Globe className="w-4 h-4" />
                        <span>Public - Anyone on or off SHEconomy</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="connections">
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4" />
                        <span>Connections only</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="private">
                      <div className="flex items-center space-x-2">
                        <Lock className="w-4 h-4" />
                        <span>Private - Only you</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity visibility</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show your activity feed</p>
                  <p className="text-sm text-gray-600">Let others see your posts, likes, and comments</p>
                </div>
                <Switch checked={showActivity} onCheckedChange={setShowActivity} />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Show your connections</p>
                  <p className="text-sm text-gray-600">Let others see who you're connected with</p>
                </div>
                <Switch checked={showConnections} onCheckedChange={setShowConnections} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Search visibility</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Let search engines find your profile</p>
                    <p className="text-sm text-gray-600">Make your public profile discoverable on search engines</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button>Save Changes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}