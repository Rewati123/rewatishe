
// app/not-found.js
"use client"
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function NotFound() {
  const router = useRouter()

  useEffect(() => {
    // Add a body class so we can hide the global header/footer while 404 is visible
    document.body.classList.add('not-found-page')
    return () => document.body.classList.remove('not-found-page')
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-pink-50 p-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
          {/* Left content */}
          <div className="lg:w-1/2 text-left">
            <div className="mb-8">
              <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium bg-pink-100 text-pink-800 mb-6">
                Error 404
              </span>
              <h1 className="text-5xl font-bold text-gray-900 mb-4">Oops! Page not found</h1>
              <p className="text-xl text-gray-600 mb-8">
                The page you're looking for seems to have wandered off into the digital void. Don't worry, we can help you find your way back.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 mb-12">
              <button
                onClick={() => router.back()}
                className="inline-flex items-center px-6 py-3 border-2 border-pink-600 text-pink-600 rounded-lg font-medium hover:bg-pink-50 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Go Back
              </button>
              <Link
                href="/"
                className="inline-flex items-center px-6 py-3 bg-pink-600 text-white rounded-lg font-medium hover:bg-pink-700 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Home Page
              </Link>
            </div>
          </div>

          {/* Right SVG illustration */}
          <div className="lg:w-1/2 flex justify-center">
            <div className="relative">
              <div className="absolute -inset-4 bg-gradient-to-r from-pink-100 to-purple-100 rounded-full blur-xl opacity-50"></div>
              <svg width="400" height="400" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative">
                <circle cx="200" cy="200" r="180" fill="#FDF2F8" />
                <circle cx="200" cy="200" r="190" stroke="#DB2777" strokeWidth="2" strokeDasharray="10 5" />
                <circle cx="280" cy="150" r="40" stroke="#DB2777" strokeWidth="12" fill="none" />
                <line x1="320" y1="190" x2="350" y2="220" stroke="#DB2777" strokeWidth="12" strokeLinecap="round" />
                <text x="120" y="250" fontSize="100" fontWeight="bold" fill="#DB2777" fontFamily="Arial, sans-serif">404</text>
                <circle cx="120" cy="120" r="12" fill="#F472B6" opacity="0.8">
                  <animate attributeName="cy" values="120;110;120" dur="3s" repeatCount="indefinite" />
                </circle>
                <circle cx="300" cy="280" r="8" fill="#F472B6" opacity="0.6">
                  <animate attributeName="cy" values="280;290;280" dur="2.5s" repeatCount="indefinite" />
                </circle>
                <circle cx="150" cy="320" r="6" fill="#F472B6" opacity="0.7">
                  <animate attributeName="cx" values="150;160;150" dur="4s" repeatCount="indefinite" />
                </circle>
                <g transform="translate(180, 120)">
                  <circle r="20" fill="#DB2777" />
                  <text x="0" y="5" textAnchor="middle" fontSize="28" fontWeight="bold" fill="white" fontFamily="Arial, sans-serif">?</text>
                </g>
                <rect x="100" y="280" width="60" height="40" rx="4" fill="white" stroke="#DB2777" strokeWidth="2" />
                <line x1="120" y1="290" x2="140" y2="290" stroke="#DB2777" strokeWidth="1.5" />
                <line x1="120" y1="300" x2="140" y2="300" stroke="#DB2777" strokeWidth="1.5" />
                <line x1="120" y1="310" x2="140" y2="310" stroke="#DB2777" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
