"use client"

import { useState } from "react"
import { ArrowLeft, Mail } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { useRouter } from "next/navigation"

export default function EmailNotifications() {
  const router = useRouter()
  const [notifications, setNotifications] = useState({
    connections: true,
    messages: true,
    posts: false,
    jobs: true,
    marketing: false
  })

  const updateNotification = (key, value) => {
    setNotifications(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Email notifications</h1>
            <p className="text-gray-600">Choose what updates you receive via email</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Mail className="w-5 h-5" />
              <span>Email preferences</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Connection requests</p>
                <p className="text-sm text-gray-600">When someone wants to connect with you</p>
              </div>
              <Switch 
                checked={notifications.connections} 
                onCheckedChange={(value) => updateNotification('connections', value)} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Messages</p>
                <p className="text-sm text-gray-600">When you receive new messages</p>
              </div>
              <Switch 
                checked={notifications.messages} 
                onCheckedChange={(value) => updateNotification('messages', value)} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Post interactions</p>
                <p className="text-sm text-gray-600">Likes, comments, and shares on your posts</p>
              </div>
              <Switch 
                checked={notifications.posts} 
                onCheckedChange={(value) => updateNotification('posts', value)} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Job opportunities</p>
                <p className="text-sm text-gray-600">Relevant job postings and career updates</p>
              </div>
              <Switch 
                checked={notifications.jobs} 
                onCheckedChange={(value) => updateNotification('jobs', value)} 
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Marketing emails</p>
                <p className="text-sm text-gray-600">Product updates and promotional content</p>
              </div>
              <Switch 
                checked={notifications.marketing} 
                onCheckedChange={(value) => updateNotification('marketing', value)} 
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end mt-6">
          <Button>Save Preferences</Button>
        </div>
      </div>
    </div>
  )
}