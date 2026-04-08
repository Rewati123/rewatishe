"use client"

import React, { useState, useEffect } from "react"
import useAuthStore from "@/stores/authStore"
import AIChatInterface from "@/components/chat/AIChatInterface"
import LoginModal from "@/components/login-modal"
import GenderVerificationModal from "@/components/gender-verification-modal"

/**
 * AI Chat Page Component
 * Shows auth modal for unauthenticated users and gender verification for authenticated users
 */
export default function AIChatPage() {
  const { isAuthenticated, user, profile } = useAuthStore()
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showGenderModal, setShowGenderModal] = useState(false)

  // Check authentication and gender verification
  const isGenderVerified = profile?.is_verified && profile?.gender === true

  // Show appropriate modal based on auth state
  const shouldShowAuthModal = !isAuthenticated
  const shouldShowGenderModal = isAuthenticated && !isGenderVerified

  // Auto-open modals when needed
  useEffect(() => {
    if (shouldShowAuthModal) {
      setShowAuthModal(true)
    } else if (shouldShowGenderModal) {
      setShowGenderModal(true)
    }
  }, [shouldShowAuthModal, shouldShowGenderModal])

  // Handle successful authentication
  const handleAuthSuccess = () => {
    setShowAuthModal(false)
    // Check if gender verification is needed
    if (!isGenderVerified) {
      setShowGenderModal(true)
    }
  }

  // Handle successful gender verification
  const handleGenderVerificationSuccess = () => {
    setShowGenderModal(false)
  }

  // If user is authenticated and verified, show AI chat interface
  if (isAuthenticated && isGenderVerified) {
    return <AIChatInterface />
  }

  // Show landing page with modals for authentication/verification
  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-6">
      <div className="max-w-2xl mx-auto text-center">
        <div className="bg-white rounded-xl shadow-lg p-8">
          <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-4">AI Business Assistant</h1>
          <p className="text-gray-600 mb-6">
            Get instant help with business questions, brainstorming ideas, and strategic advice. 
            Our AI assistant is trained to help women entrepreneurs succeed.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-purple-50 rounded-lg">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="font-medium text-gray-900">Instant Answers</h3>
              <p className="text-sm text-gray-600">Get immediate responses to business questions</p>
            </div>
            
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 className="font-medium text-gray-900">Smart Advice</h3>
              <p className="text-sm text-gray-600">AI-powered business insights and recommendations</p>
            </div>
            
            <div className="p-4 bg-green-50 rounded-lg">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-2">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h3 className="font-medium text-gray-900">Private & Secure</h3>
              <p className="text-sm text-gray-600">Your conversations are secure and confidential</p>
            </div>
          </div>
          
          {!isAuthenticated ? (
            <div>
              <p className="text-sm text-gray-500 mb-4">Please sign in to access AI chat features</p>
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-300 transform hover:scale-105"
              >
                Sign In to Continue
              </button>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-500 mb-4">Verification required to access AI chat features</p>
              <button
                onClick={() => setShowGenderModal(true)}
                className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-3 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-300 transform hover:scale-105"
              >
                Complete Verification
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Authentication Modal */}
      {showAuthModal && (
        <LoginModal
          isOpen={showAuthModal}
          onClose={() => setShowAuthModal(false)}
          redirectUrl="/chat/ai"
          onSuccess={handleAuthSuccess}
        />
      )}

      {/* Gender Verification Modal */}
      {showGenderModal && (
        <GenderVerificationModal
          isOpen={showGenderModal}
          onClose={() => setShowGenderModal(false)}
          userId={user?.id}
          onVerificationComplete={handleGenderVerificationSuccess}
        />
      )}
    </div>
  )
}
