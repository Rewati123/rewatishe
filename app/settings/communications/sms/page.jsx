"use client"

import { ArrowLeft, MessageSquare } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useRouter } from "next/navigation"

export default function SMSNotifications() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center space-x-4 mb-6">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">SMS notifications</h1>
            <p className="text-gray-600">Get updates via text message</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MessageSquare className="w-5 h-5" />
              <span>SMS settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <Input id="phone" placeholder="+1 (555) 123-4567" />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Security alerts</p>
                <p className="text-sm text-gray-600">Login attempts and security updates</p>
              </div>
              <Switch defaultChecked />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Marketing messages</p>
                <p className="text-sm text-gray-600">Promotional content and updates</p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end mt-6">
          <Button>Save Settings</Button>
        </div>
      </div>
    </div>
  )
}