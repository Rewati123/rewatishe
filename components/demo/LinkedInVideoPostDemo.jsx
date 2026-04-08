"use client"

import { useState } from "react"
import VideoPostCard from "@/components/Community/feed/post-variants/VideoPostCard"
import LinkedInPostVideoCard from "@/components/ui/linkedin-post-video-card"

const LinkedInVideoPostDemo = () => {
  const [selectedDemo, setSelectedDemo] = useState("integrated")

  // Sample post data matching the LinkedIn screenshot
  const samplePost = {
    id: "demo-post-1",
    post_type: "video",
    content: "Are you merely practicing, or are you truly progressing?\nMany mistake effort for impact,\nBelieving sheer hours will pave the path to mastery. ...more",
    videoUrls: [
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
    ],
    videoThumbnail: "https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg",
    createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
    author: {
      id: "kawaldeep-singh",
      name: "Kawaldeep Singh",
      username: "kawaldeep",
      avatar: "/avatars/1.png",
      title: "3rd+",
      headline: "77K+ LinkedIn Family | 360+ Impressions | Organic Growth & Digital Marketing",
      location: "Delhi, India",
      isVerified: true,
      shop_name: "Digital Growth Hub"
    },
    stats: {
      reactions: 303,
      comments: 4,
      shares: 36,
      views: 15420
    },
    userReaction: null,
    isOwner: false,
    visibility: "public"
  }

  const handleLike = (postId, reactionType) => {
    console.log(`Liked post ${postId} with reaction: ${reactionType}`)
  }

  const handleComment = (postId) => {
    console.log(`Opening comments for post: ${postId}`)
  }

  const handleRepost = (postId) => {
    console.log(`Reposting post: ${postId}`)
  }

  const handleShare = (postId) => {
    console.log(`Sharing post: ${postId}`)
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            LinkedIn-Style Video Post Card Demo
          </h1>
          <p className="text-gray-600 mb-6">
            Choose between the integrated SHEconomy version or the standalone LinkedIn-style component.
          </p>
          
          {/* Demo Selector */}
          <div className="flex space-x-4 mb-8">
            <button
              onClick={() => setSelectedDemo("integrated")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedDemo === "integrated"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              Integrated SHEconomy Version
            </button>
            <button
              onClick={() => setSelectedDemo("standalone")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedDemo === "standalone"
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
              }`}
            >
              Standalone LinkedIn Version
            </button>
          </div>
        </div>

        {/* Demo Content */}
        <div className="space-y-6">
          {selectedDemo === "integrated" ? (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Integrated SHEconomy Video Post Card
              </h2>
              <p className="text-gray-600 mb-6">
                This version integrates with the existing SHEconomy feed system, including stores, authentication, and real-time features.
              </p>
              <VideoPostCard
                post={samplePost}
                onLike={handleLike}
                onComment={handleComment}
                onRepost={handleRepost}
                onShare={handleShare}
              />
            </div>
          ) : (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Standalone LinkedIn-Style Video Card
              </h2>
              <p className="text-gray-600 mb-6">
                This is a standalone component that mimics LinkedIn's video post design exactly.
              </p>
              <LinkedInPostVideoCard
                post={samplePost}
                onLike={handleLike}
                onComment={handleComment}
                onRepost={handleRepost}
                onShare={handleShare}
              />
            </div>
          )}
        </div>

        {/* Features List */}
        <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Key Features Implemented
          </h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Video Player Features:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Play/Pause on click</li>
                <li>• Mute/Unmute controls</li>
                <li>• Fullscreen support</li>
                <li>• Progress bar indicator</li>
                <li>• View count display</li>
                <li>• Video duration display</li>
                <li>• Auto-hide controls</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900">Social Features:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Like, Comment, Repost, Send actions</li>
                <li>• Reaction summary with icons</li>
                <li>• Comments section</li>
                <li>• Follow/Following button</li>
                <li>• Post menu actions</li>
                <li>• User verification badges</li>
                <li>• Shop/Business integration</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Usage Instructions */}
        <div className="mt-8 bg-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-4">
            How to Use
          </h3>
          <div className="text-sm text-blue-800 space-y-2">
            <p>
              <strong>For Video Posts:</strong> The system automatically detects posts with video content and renders them using the VideoPostCard component.
            </p>
            <p>
              <strong>Video Detection:</strong> Posts are considered video posts if they have:
            </p>
            <ul className="ml-4 space-y-1">
              <li>• <code>post_type: "video"</code></li>
              <li>• <code>videoUrls</code> array with video URLs</li>
              <li>• <code>videoUrl</code> property</li>
              <li>• Image URLs ending with video extensions (.mp4, .mov, .webm)</li>
            </ul>
            <p>
              <strong>Integration:</strong> The VideoPostCard is automatically used by the PostCardRenderer when video content is detected.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LinkedInVideoPostDemo