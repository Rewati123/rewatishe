"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import PostCard from "./post-card"
import PostListingCard from "./PostListingCard"
import useFeedStore from "@/stores/community/feed-store"
import { parsePostContent, truncateHtmlContent } from "@/lib/utils/community/content-parser"
import SafeContentRenderer from "./SafeContentRenderer"
 

export default function PostContent({ 
  content, 
  imageUrls = [], 
  videoUrls = [], 
  poll,
  postData
}) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0)
  const [isMobile, setIsMobile] = useState(false)
  const [showFullPostCard, setShowFullPostCard] = useState(false)
  const [isVoting, setIsVoting] = useState(false)
  const [showVotersPopup, setShowVotersPopup] = useState(false)
  const [selectedOptionId, setSelectedOptionId] = useState(null)
  const [votersList, setVotersList] = useState([])
  const [isLoadingVoters, setIsLoadingVoters] = useState(false)
  const [showAllVotersPopup, setShowAllVotersPopup] = useState(false)
  const [allVotersList, setAllVotersList] = useState([])
  const [isLoadingAllVoters, setIsLoadingAllVoters] = useState(false)

  const voteInPoll = useFeedStore(state => state.voteInPoll)
  const getPollVoters = useFeedStore(state => state.getPollVoters)
  const getPollAllVoters = useFeedStore(state => state.getPollAllVoters)

  useEffect(() => {
    const checkIfMobile = () => setIsMobile(window.innerWidth < 768)
    checkIfMobile()
    window.addEventListener('resize', checkIfMobile)
    return () => window.removeEventListener('resize', checkIfMobile)
  }, [])


  const maxLength = 300
  const parsedContent = parsePostContent(content)
  const shouldTruncate = content.length > maxLength
  const displayContent = shouldTruncate && !isExpanded 
    ? truncateHtmlContent(parsedContent, maxLength)
    : parsedContent

  // Debug logging to check content processing
  if (content && (content.includes('<') || content.includes('>'))) {
    console.log('Raw content:', content);
    console.log('Parsed content:', parsedContent);
  }

  const nextImage = () => setCurrentImageIndex(prev => (prev + 1) % imageUrls.length)
  const prevImage = () => setCurrentImageIndex(prev => (prev - 1 + imageUrls.length) % imageUrls.length)
  const nextVideo = () => setCurrentVideoIndex(prev => (prev + 1) % videoUrls.length)
  const prevVideo = () => setCurrentVideoIndex(prev => (prev - 1 + videoUrls.length) % videoUrls.length)

  const openFullPostCard = () => {
    setShowFullPostCard(true)
  }

  const closeFullPostCard = () => {
    setShowFullPostCard(false)
  }

  const handleVote = async (optionId) => {
    if (!poll?.id || isVoting) return;
    
    if (poll.hasVoted) {
      alert("You've already voted in this poll");
      return;
    }
    
    if (!poll.isActive) {
      alert("This poll has ended");
      return;
    }

    setIsVoting(true);
    try {
      const result = await voteInPoll(poll.id, optionId);
      if (!result.success) {
        alert(result.error || "Failed to vote");
      }
    } catch (error) {
      console.error("Voting error:", error);
      alert(error.message || "An error occurred while voting");
    } finally {
      setIsVoting(false);
    }
  }

  const fetchVoters = async (optionId) => {
    if (!poll?.id || isLoadingVoters) return;
    
    setIsLoadingVoters(true);
    setSelectedOptionId(optionId);
    
    try {
      const result = await getPollVoters(poll.id, optionId);
      if (result.success) {
        setVotersList(result.voters);
        setShowVotersPopup(true);
      } else {
        throw new Error(result.error || "Failed to fetch voters");
      }
    } catch (error) {
      console.error("Error fetching voters:", error);
      alert(error.message || "Failed to load voters list");
    } finally {
      setIsLoadingVoters(false);
    }
  }

 const fetchAllVoters = async () => {
  if (!poll?.id || isLoadingAllVoters) return;

  setIsLoadingAllVoters(true);
  
  try {
    const result = await getPollAllVoters(poll.id);
    
    if (result.success) {
      setAllVotersList(result.voters);
      setShowAllVotersPopup(true);
    } else {
      throw new Error(result.error);
    }
  } catch (error) {
    console.error("Voters fetch error:", error);
    alert(error.message || "Could not load voters list");
  } finally {
    setIsLoadingAllVoters(false);
  }
};

  const renderVotersList = (voters) => {
    return (
      <ul className="divide-y">
        {voters.map((user, index) => (
          <li key={index} className="py-3 flex items-center">
            <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 overflow-hidden">
              {user.avatar && (
                <img 
                  src={user.avatar} 
                  alt={user.name} 
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "/default-avatar.png";
                  }}
                />
              )}
              {!user.avatar && (
                <div className="h-full w-full flex items-center justify-center bg-gray-300 text-gray-600">
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-900">
                {user.name}
                {user.optionText && (
                  <span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                    Voted: {user.optionText}
                  </span>
                )}
              </p>
              {user.username && (
                <p className="text-sm text-gray-500">@{user.username}</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="px-4 pb-3 sm:px-6">
      {/* Text Content */}
      <div className="max-w-none">
        <SafeContentRenderer 
          content={displayContent}
          className="post-content text-gray-900 leading-relaxed text-sm"
        />
        {shouldTruncate && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-blue-600 hover:text-blue-700 font-medium text-sm mt-1 hover:underline"
          >
            {isExpanded ? "See less" : "See more"}
          </button>
        )}
      </div>

      {/* Product/Service Listing Display */}
      {postData?.listing && postData?.listing?.listing_type && (
        <div className="mt-4">
          <PostListingCard listing={postData.listing} />
        </div>
      )}

      {/* Media Content */}
      {(imageUrls.length > 0 || videoUrls.length > 0) && (
        <div className="mt-3">
          {/* Desktop View - Carousel */}
          {!isMobile && (
            <>
              {/* Image Carousel */}
              {imageUrls.length > 0 && (
                <div className="relative mb-4">
                  <img
                    src={imageUrls[currentImageIndex]}
                    alt={`Post image ${currentImageIndex + 1}`}
                    className="w-full max-w-full object-cover rounded-md"
                  />
                  
                  {imageUrls.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full"
                      >
                        <ChevronLeft size={24} />
                      </button>
                      <button
                        onClick={nextImage}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full"
                      >
                        <ChevronRight size={24} />
                      </button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                        {currentImageIndex + 1} / {imageUrls.length}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Video Carousel */}
              {videoUrls.length > 0 && (
                <div className="relative">
                  <video
                    controls
                    className="w-full max-w-full max-h-[500px] object-cover rounded-md"
                  >
                    <source src={videoUrls[currentVideoIndex]} type="video/mp4" />
                    Your browser doesn't support videos
                  </video>
                  
                  {videoUrls.length > 1 && (
                    <>
                      <button
                        onClick={prevVideo}
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full"
                      >
                        <ChevronLeft size={24} />
                      </button>
                      <button
                        onClick={nextVideo}
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/30 text-white p-1 rounded-full"
                      >
                        <ChevronRight size={24} />
                      </button>
                      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs px-2 py-1 rounded-full">
                        {currentVideoIndex + 1} / {videoUrls.length}
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}

          {/* Mobile View - Horizontal Scroll */}
          {isMobile && (
            <div className="space-y-3">
              {/* Images Horizontal Scroll */}
              {imageUrls.length > 0 && (
                <div className="overflow-x-auto pb-2 scrollbar-hide">
                  <div className="flex space-x-2" style={{ width: `${imageUrls.length * 88}%` }}>
                    {imageUrls.map((url, index) => (
                      <div 
                        key={index} 
                        className="flex-shrink-0 w-[85%]"
                        onClick={openFullPostCard}
                      >
                        <img
                          src={url}
                          alt={`Post image ${index + 1}`}
                          className="w-full max-h-[400px] object-cover rounded-md"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Videos Horizontal Scroll */}
              {videoUrls.length > 0 && (
                <div className="overflow-x-auto pb-2 scrollbar-hide">
                  <div className="flex space-x-2" style={{ width: `${videoUrls.length * 88}%` }}>
                    {videoUrls.map((url, index) => (
                      <div 
                        key={index} 
                        className="flex-shrink-0 w-[85%]"
                        onClick={openFullPostCard}
                      >
                        <video
                          className="w-full max-h-[400px] object-cover rounded-md"
                        >
                          <source src={url} type="video/mp4" />
                          Your browser doesn't support videos
                        </video>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
{/* Poll Content */}
{poll && (
  <div className="mt-3 border border-gray-200 rounded-lg p-4">
    <h3 className="font-medium text-gray-900 mb-3">{poll.question}</h3>
    <div className="space-y-2">
      {poll.options.map((option) => (
        <div key={option.id}>
          <div
            onClick={() => !poll.hasVoted && poll.isActive && !isVoting && handleVote(option.id)}
            className={`w-full text-left p-2 rounded-md border ${
              poll.userVote === option.id
                ? "border-blue-500 bg-blue-50"
                : "border-gray-200 hover:bg-gray-50"
            } ${
              (poll.hasVoted || !poll.isActive || isVoting) 
                ? "opacity-80 cursor-not-allowed" 
                : "cursor-pointer"
            }`}
          >
            <div className="flex justify-between items-center">
              <span>
                {isVoting && poll.userVote === option.id 
                  ? "Voting..." 
                  : option.text}
              </span>
              {poll.hasVoted && (
                <span 
                  onClick={(e) => {
                    e.stopPropagation();
                    fetchVoters(option.id);
                  }}
                  className="text-sm text-gray-500 hover:text-gray-700 hover:underline cursor-pointer"
                >
                  {option.percentage}% ({option.voteCount})
                </span>
              )}
            </div>
            {poll.hasVoted && (
              <div
                className="h-1 bg-blue-100 mt-1 rounded-full"
                style={{ width: `${option.percentage}%` }}
              />
            )}
          </div>
        </div>
      ))}
    </div>
    <p 
      onClick={fetchAllVoters}
      className="text-xs text-gray-500 mt-2 cursor-pointer hover:underline"
    >
      {poll.totalVotes} votes • {poll.isActive ? "Live" : "Closed"}
      {poll.isActive && !poll.hasVoted && " - Click to vote"}
    </p>
  </div>
)}


    {/* Voters List Popup (for specific option) */}
{showVotersPopup && (
  <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
    <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
      <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
        <h3 className="font-medium text-lg">
          Voters for: {poll.options.find(o => o.id === selectedOptionId)?.text}
        </h3>
        <button 
          onClick={() => setShowVotersPopup(false)}
          className="text-gray-500 hover:text-gray-700"
        >
          <X size={24} />
        </button>
      </div>
      
      <div className="p-4">
        {isLoadingVoters ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        ) : votersList.length > 0 ? (
          renderVotersList(votersList)
        ) : (
          <p className="text-gray-500 text-center py-4">No voters found</p>
        )}
      </div>
    </div>
  </div>
)}

      {/* All Voters Popup (for total votes) */}
      {showAllVotersPopup && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
              <h3 className="font-medium text-lg">
                All Voters ({poll.totalVotes})
              </h3>
              <button 
                onClick={() => setShowAllVotersPopup(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-4">
              {isLoadingAllVoters ? (
                <div className="flex justify-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                </div>
              ) : allVotersList.length > 0 ? (
                renderVotersList(allVotersList)
              ) : (
                <p className="text-gray-500 text-center py-4">No voters found</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full Post Card Modal (Mobile Only) */}
      {isMobile && showFullPostCard && (
        <div className="fixed inset-0 bg-white z-50 overflow-y-auto">
          <div className="sticky top-0 z-10 bg-white flex justify-end p-4 border-b">
            <button 
              onClick={closeFullPostCard}
              className="text-gray-500 p-2 rounded-full hover:bg-gray-100"
            >
              <X size={24} />
            </button>
          </div>

          <div className="p-4">
            <PostCard post={postData} isInModal={true} />
          </div>
        </div>
      )}
    </div>
  )
}
