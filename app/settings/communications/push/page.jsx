"use client"

import { useState } from "react"
import { ArrowLeft, Smartphone } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useRouter } from "next/navigation"

export default function PushNotifications() {
  const router = useRouter()
  const [pushEnabled, setPushEnabled] = useState(true)
  const [notifications, setNotifications] = useState({
    messages: true,
    connections: true,
    posts: false,
    jobs: true
  })

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Push notifications</h1>
            <p className="text-gray-600">Manage notifications on your devices</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Smartphone className="w-5 h-5" />
              <span>Push notification settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Enable push notifications</p>
                <p className="text-sm text-gray-600">Receive notifications on your devices</p>
              </div>
              <Switch checked={pushEnabled} onCheckedChange={setPushEnabled} />
            </div>

            {pushEnabled && (
              <>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Messages</p>
                    <p className="text-sm text-gray-600">New message notifications</p>
                  </div>
                  <Switch 
                    checked={notifications.messages} 
                    onCheckedChange={(value) => setNotifications(prev => ({ ...prev, messages: value }))} 
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Connections</p>
                    <p className="text-sm text-gray-600">Connection requests and updates</p>
                  </div>
                  <Switch 
                    checked={notifications.connections} 
                    onCheckedChange={(value) => setNotifications(prev => ({ ...prev, connections: value }))} 
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Post activity</p>
                    <p className="text-sm text-gray-600">Likes and comments on your posts</p>
                  </div>
                  <Switch 
                    checked={notifications.posts} 
                    onCheckedChange={(value) => setNotifications(prev => ({ ...prev, posts: value }))} 
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Job alerts</p>
                    <p className="text-sm text-gray-600">New job opportunities</p>
                  </div>
                  <Switch 
                    checked={notifications.jobs} 
                    onCheckedChange={(value) => setNotifications(prev => ({ ...prev, jobs: value }))} 
                  />
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end mt-6">
          <Button>Save Settings</Button>
        </div>
      </div>
    </div>
  )
}