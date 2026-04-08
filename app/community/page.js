"use client";

import React, { useState, useEffect, useRef } from "react";
import useAuthStore from "@/stores/authStore";
import useFeedStore from "@/stores/community/feed-store";
import { useFeedInfiniteScroll } from "@/hooks/useInfiniteScroll";

import SHEconomySidebar from "@/components/Community/layout/sheconomy-sidebar";
import SHEconomyPostComposerTrigger from "@/components/Community/post-composer/sheconomy-post-composer-trigger";
import PostCardRenderer from "@/components/Community/feed/PostCardRenderer";
import SHEconomySuggestionsSidebar from "@/components/Community/layout/sheconomy-suggestions-sidebar";
import SHEconomyPostCard from "@/components/Community/feed/sheconomy-post-card";
import ErrorMessage from "@/components/ui/error-message";
import FloatingActionButton from "@/components/ui/floating-action-button";
import LoginModal from "@/components/login-modal";
import GenderVerificationModal from "@/components/gender-verification-modal";

// Community content component
function CommunityContent() {
  const feedStore = useFeedStore();
  const {
    posts,
    feedLoading,
    hasMorePosts,
    feedError,
    loadingTriggerRef,
    refreshFeed,
  } = useFeedInfiniteScroll(feedStore);

  // Refs for sticky sidebars
  const leftSidebarRef = useRef(null);
  const rightSidebarRef = useRef(null);
  const contentRef = useRef(null);

  // State for sidebar positioning
  const [leftSidebarStyle, setLeftSidebarStyle] = useState({});
  const [rightSidebarStyle, setRightSidebarStyle] = useState({});

  // Handle scroll for sticky sidebars (LinkedIn style)
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current || !leftSidebarRef.current || !rightSidebarRef.current) return;

      const contentRect = contentRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;

      // Calculate positions for LinkedIn-style sticky behavior
      const maxScroll = contentRect.height - windowHeight;
      const currentScroll = Math.min(scrollTop, maxScroll);

      // For left sidebar
      if (leftSidebarRef.current) {
        const sidebarHeight = leftSidebarRef.current.offsetHeight;
        
        if (sidebarHeight > windowHeight) {
          // If sidebar is taller than viewport, implement LinkedIn-style scrolling
          const maxTranslateY = windowHeight - sidebarHeight - 80;
          const translateY = Math.max(Math.min(currentScroll * 0.5, maxTranslateY), 0);
          
          setLeftSidebarStyle({
            transform: `translateY(${translateY}px)`,
            transition: 'transform 0.2s ease-out',
          });
        } else {
          // If sidebar fits in viewport, make it sticky
          setLeftSidebarStyle({
            position: 'sticky',
            top: '80px',
          });
        }
      }

      // For right sidebar
      if (rightSidebarRef.current) {
        const sidebarHeight = rightSidebarRef.current.offsetHeight;
        
        if (sidebarHeight > windowHeight) {
          const maxTranslateY = windowHeight - sidebarHeight - 80;
          const translateY = Math.max(Math.min(currentScroll * 0.5, maxTranslateY), 0);
          
          setRightSidebarStyle({
            transform: `translateY(${translateY}px)`,
            transition: 'transform 0.2s ease-out',
          });
        } else {
          setRightSidebarStyle({
            position: 'sticky',
            top: '80px',
          });
        }
      }
    };

    // Initial calculation
    handleScroll();

    // Add scroll event listener
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);

    // Cleanup
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [posts.length]);

  const handlePostCreated = () => {
    refreshFeed();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 lg:pt-8 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto">
          {/* Main Grid Container */}
          <div ref={contentRef} className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            {/* Left Sidebar */}
            <div className="hidden lg:block lg:w-72 flex-shrink-0">
              <div 
                ref={leftSidebarRef}
                style={leftSidebarStyle}
                className="space-y-4"
              >
                <SHEconomySidebar />
              </div>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 min-w-0">
              <div className="space-y-4">
                {/* Post Composer Card */}
                <div className="hidden lg:block">
                  <SHEconomyPostComposerTrigger
                    onPostCreated={handlePostCreated}
                  />
                </div>

                {/* Error Message */}
                {feedError && (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                    <ErrorMessage
                      message={feedError.message || "Error loading posts"}
                      onDismiss={() => {}}
                    />
                  </div>
                )}

                {/* Posts Feed */}
                <div className="space-y-4">
                  {posts.map((post) => (
                    <div key={post.id}>
                      <SHEconomyPostCard post={post} />
                    </div>
                  ))}

                  {/* Loading Skeletons */}
                  {posts.length === 0 && feedLoading && (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, index) => (
                        <div
                          key={index}
                          className="bg-white border border-gray-200 rounded-lg shadow-sm p-6 animate-pulse"
                        >
                          <div className="flex items-start space-x-4 mb-4">
                            <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                            </div>
                          </div>
                          <div className="space-y-3">
                            <div className="h-4 bg-gray-200 rounded w-full"></div>
                            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                          </div>
                          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                            <div className="flex space-x-4">
                              <div className="h-8 bg-gray-200 rounded w-20"></div>
                              <div className="h-8 bg-gray-200 rounded w-20"></div>
                              <div className="h-8 bg-gray-200 rounded w-20"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Empty State */}
                  {posts.length === 0 && !feedLoading && !feedError && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                      <div className="text-gray-500 mb-4">
                        <svg
                          className="w-20 h-20 mx-auto mb-4 text-gray-300"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1}
                            d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                          />
                        </svg>
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">
                          No posts yet
                        </h3>
                        <p className="text-gray-600 mb-6">
                          Be the first to start a conversation in the community!
                        </p>
                        <button
                          onClick={handlePostCreated}
                          className="bg-pink-600 text-white px-6 py-2 rounded-lg hover:bg-pink-700 transition-colors font-medium"
                        >
                          Create First Post
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Load More Trigger */}
                  {posts.length > 0 && hasMorePosts && (
                    <div
                      ref={loadingTriggerRef}
                      className="flex justify-center py-8"
                    >
                      {feedLoading ? (
                        <div className="flex items-center space-x-3 text-gray-500 bg-white rounded-lg px-6 py-3 border border-gray-200">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-pink-600"></div>
                          <span className="text-sm">Loading more posts...</span>
                        </div>
                      ) : (
                        <div className="h-1"></div>
                      )}
                    </div>
                  )}

                  {/* End of Feed */}
                  {posts.length > 0 && !hasMorePosts && !feedLoading && (
                    <div className="text-center py-8">
                      <div className="text-gray-400 text-sm">
                        <div className="flex items-center justify-center space-x-3">
                          <div className="h-px bg-gray-300 flex-1"></div>
                          <span className="px-3">
                            You've seen all posts for now
                          </span>
                          <div className="h-px bg-gray-300 flex-1"></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="hidden lg:block lg:w-72 flex-shrink-0">
              <div 
                ref={rightSidebarRef}
                style={rightSidebarStyle}
                className="space-y-6"
              >
                <SHEconomySuggestionsSidebar />

                {/* Community Guidelines Card */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Community Guidelines
                  </h3>
                  <ul className="text-sm text-gray-600 space-y-2">
                    <li className="flex items-start space-x-2">
                      <span className="text-pink-600 mt-0.5">•</span>
                      <span>Be respectful and kind to others</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-pink-600 mt-0.5">•</span>
                      <span>Share authentic experiences</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-pink-600 mt-0.5">•</span>
                      <span>Maintain a supportive environment</span>
                    </li>
                    <li className="flex items-start space-x-2">
                      <span className="text-pink-600 mt-0.5">•</span>
                      <span>Keep discussions relevant and helpful</span>
                    </li>
                  </ul>
                </div>

                {/* Footer */}
                <div className="text-center text-xs text-gray-500 pt-4">
                  <p>© 2024 SHEconomy Community</p>
                  <p className="mt-1">Empowering women together</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadProfile = useAuthStore((state) => state.loadProfile);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!hasInitialized) {
      console.log("🔄 Community: Initializing auth...");
      initializeAuth();
      setHasInitialized(true);
    }
  }, [hasInitialized, initializeAuth]);

  useEffect(() => {
    if (isAuthenticated && user && !profile && !isLoading) {
      console.log("🔄 Community: Loading profile...");
      loadProfile(user.id);
    }
  }, [isAuthenticated, user, profile, isLoading, loadProfile]);

  const isGenderVerified = profile?.is_verified && profile?.gender === true;

  useEffect(() => {
    console.log("🏠 Community state:", {
      mounted,
      hasInitialized,
      isLoading,
      isAuthenticated,
      hasProfile: !!profile,
      isGenderVerified,
      timestamp: new Date().toISOString(),
    });
  }, [
    mounted,
    hasInitialized,
    isLoading,
    isAuthenticated,
    profile,
    isGenderVerified,
  ]);

  const shouldShowAuthModal =
    mounted && hasInitialized && !isLoading && !isAuthenticated;
  const shouldShowGenderModal =
    mounted &&
    hasInitialized &&
    !isLoading &&
    isAuthenticated &&
    profile &&
    !isGenderVerified;

  useEffect(() => {
    if (!hasInitialized || isLoading) {
      return;
    }

    if (isAuthenticated && !profile) {
      console.log("🏠 Community: Waiting for profile to load...");
      return;
    }

    const timer = setTimeout(() => {
      if (shouldShowAuthModal) {
        console.log("🚪 Community: Showing auth modal");
        setShowAuthModal(true);
      } else if (shouldShowGenderModal) {
        console.log("🏷️ Community: Showing gender verification modal");
        setShowGenderModal(true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [
    shouldShowAuthModal,
    shouldShowGenderModal,
    hasInitialized,
    isLoading,
    isAuthenticated,
    profile,
  ]);

  const handleAuthSuccess = async () => {
    setShowAuthModal(false);

    if (!user) return;

    try {
      await loadProfile(user.id);
      const updatedProfile = useAuthStore.getState().profile;
      const isVerified =
        updatedProfile?.is_verified && updatedProfile?.gender === true;

      if (!isVerified) {
        setShowGenderModal(true);
      }
    } catch (error) {
      console.error("Error loading profile after auth:", error);
    }
  };

  const handleGenderVerificationSuccess = async () => {
    if (!user) {
      setShowGenderModal(false);
      return;
    }

    try {
      await loadProfile(user.id);
      setShowGenderModal(false);
    } catch (error) {
      console.error("Error loading profile after verification:", error);
      setShowGenderModal(false);
    }
  };

  if (
    !mounted ||
    !hasInitialized ||
    isLoading ||
    (isAuthenticated && !profile)
  ) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600 mx-auto mb-4"></div>
          <p className="text-gray-600">
            {!hasInitialized
              ? "Initializing..."
              : isAuthenticated && !profile
              ? "Loading profile..."
              : "Loading community..."}
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && isGenderVerified) {
    return <CommunityContent />;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-2xl mx-auto text-center">
        <div className="bg-white rounded-lg shadow-lg p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Welcome to the SHEconomy Community
          </h1>
          <p className="text-gray-600 mb-6">
            Connect with other women, share experiences, and build meaningful
            relationships in our exclusive community space.
          </p>

          {!isAuthenticated ? (
            <div>
              <p className="text-sm text-gray-500 mb-4">
                Please sign in to access the community
              </p>
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-pink-600 text-white px-6 py-3 rounded-lg hover:bg-pink-700 transition-colors font-medium"
              >
                Sign In to Continue
              </button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-4">
                Complete your profile verification to access all community
                features
              </p>
              <button
                onClick={() => setShowGenderModal(true)}
                className="bg-pink-600 text-white px-6 py-3 rounded-lg hover:bg-pink-700 transition-colors font-medium"
              >
                Complete Verification
              </button>
            </div>
          )}
        </div>
      </div>

      {showAuthModal && (
        <LoginModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          redirectUrl="/community"
          onSuccess={handleAuthSuccess}
        />
      )}

      {showGenderModal && (
        <GenderVerificationModal
          isOpen={showGenderModal}
          onClose={() => setShowGenderModal(false)}
          userId={user?.id}
          onVerificationComplete={handleGenderVerificationSuccess}
        />
      )}
    </div>
  );
}