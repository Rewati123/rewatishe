"use client"

import { useState } from "react"
import { Image, Video, Calendar, BarChart3, Plus, Award, FileText } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useAuthStore } from "@/stores/authStore"
import ProfessionalPostModal from "./professional-post-modal"

export default function PostComposerTrigger({ onPostCreated }) {
  const { user } = useAuthStore()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedPostType, setSelectedPostType] = useState('update')

  const handlePostCreated = (postData) => {
    if (onPostCreated) {
      onPostCreated(postData)
    }
    setIsModalOpen(false)
  }

  const handleOpenModal = (postType = 'update') => {
    setSelectedPostType(postType)
    setIsModalOpen(true)
  }

  return (
    <>
      {/* Trigger Card */}
      <Card className="mb-6 shadow-lg border-l-4 border-l-pink-500 hover:shadow-xl transition-all duration-200">
        <CardContent className="p-6">
          <div className="flex items-start space-x-4">
            <Avatar className="w-12 h-12 ring-2 ring-pink-100">
              <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
              <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold">
                {user?.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <button
                onClick={() => handleOpenModal('update')}
                className="w-full text-left px-4 py-3 border border-gray-300 rounded-full hover:bg-gray-50 transition-colors duration-200 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              >
                Start a post, share an update...
              </button>

              <div className="flex items-center justify-between mt-4">
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('update')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-pink-600 hover:bg-pink-50 transition-colors rounded-full px-4 py-2"
                  >
                    <Image className="w-5 h-5" />
                    <span className="text-sm font-medium">Photo</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('update')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors rounded-full px-4 py-2"
                  >
                    <Video className="w-5 h-5" />
                    <span className="text-sm font-medium">Video</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('update')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-green-600 hover:bg-green-50 transition-colors rounded-full px-4 py-2"
                  >
                    <Calendar className="w-5 h-5" />
                    <span className="text-sm font-medium">Event</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('question')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-purple-600 hover:bg-purple-50 transition-colors rounded-full px-4 py-2"
                  >
                    <BarChart3 className="w-5 h-5" />
                    <span className="text-sm font-medium">Poll</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('celebration')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-yellow-600 hover:bg-yellow-50 transition-colors rounded-full px-4 py-2"
                  >
                    <Award className="w-5 h-5" />
                    <span className="text-sm font-medium">Celebrate</span>
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal('article')}
                    className="flex items-center space-x-2 text-gray-600 hover:text-orange-600 hover:bg-orange-50 transition-colors rounded-full px-4 py-2"
                  >
                    <FileText className="w-5 h-5" />
                    <span className="text-sm font-medium">Article</span>
                  </Button>
                </div>

                <Button
                  onClick={() => handleOpenModal('update')}
                  className="bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-full px-6 py-2 shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Post
                </Button>
              </div>
            </div>
          </div>

          {/* Professional Tips */}
          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Share professional updates</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Celebrate achievements</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                <span>Ask for insights</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Professional Post Modal */}
      <ProfessionalPostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPost={handlePostCreated}
        initialPostType={selectedPostType}
      />
    </>
  )
}
