/*
* @deprecated This component is deprecated and will be removed in future versions.
* Please use RouteAuthGuard or other specific auth guard components instead.
*/

// "use client"

// import { useEffect, useState } from "react"
// import { useRouter } from "next/navigation"
// import { useAuthStore } from "@/stores/authStore"
// import { Card, CardContent } from "@/components/ui/card"
// import { Loader2, Shield, AlertTriangle } from "lucide-react"
// import { Button } from "@/components/ui/button"
// import RateLimitHandler, { useRateLimitHandler } from "@/components/ui/rate-limit-handler"

// export default function SmartAuthGuard({ 
//   children, 
//   redirectTo = "/auth/signin",
//   showLoading = true,
//   allowUnauthenticated = false 
// }) {
//   const router = useRouter()
//   const { isAuthenticated, loading, user, checkAuth } = useAuthStore()
//   const [hasChecked, setHasChecked] = useState(false)
//   const [authError, setAuthError] = useState(null)
  
//   const {
//     rateLimitError,
//     isRateLimited,
//     handleApiError,
//     clearRateLimit,
//     retryRequest
//   } = useRateLimitHandler()

//   useEffect(() => {
//     const performAuthCheck = async () => {
//       // Skip if already checked or currently loading
//       if (hasChecked || loading) return
      
//       try {
//         // Only perform auth check if we don't have a clear authentication state
//         if (isAuthenticated === null || isAuthenticated === undefined) {
//           await retryRequest(async () => {
//             const result = await checkAuth?.()
//             return result
//           })
//         }
//         setHasChecked(true)
//       } catch (error) {
//         console.error('Auth check failed:', error)
        
//         if (error?.code === "RATE_LIMIT_EXCEEDED") {
//           handleApiError(error)
//         } else {
//           setAuthError(error.message || 'Authentication check failed')
//         }
//       }
//     }

//     performAuthCheck()
//   }, [isAuthenticated, loading, hasChecked, checkAuth, retryRequest, handleApiError])

//   // Handle redirect after authentication state is clear
//   useEffect(() => {
//     if (hasChecked && isAuthenticated === false && !allowUnauthenticated && !isRateLimited) {
//       // Only redirect if we've checked and user is definitely not authenticated
//       router.push(redirectTo)
//     }
//   }, [hasChecked, isAuthenticated, allowUnauthenticated, isRateLimited, router, redirectTo])

//   // Handle retry for rate limited auth checks
//   const handleAuthRetry = async () => {
//     setHasChecked(false)
//     setAuthError(null)
//     return retryRequest(async () => {
//       const result = await checkAuth?.()
//       setHasChecked(true)
//       return result
//     })
//   }

//   // Show rate limit handler if authentication is rate limited
//   if (isRateLimited) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
//         <div className="w-full max-w-md">
//           <RateLimitHandler
//             error={rateLimitError}
//             onRetry={handleAuthRetry}
//             title="Authentication Check Limited"
//             message="Too many authentication requests. Please wait before retrying."
//             showProgress={true}
//           />
//         </div>
//       </div>
//     )
//   }

//   // Show loading state while checking authentication
//   if ((loading || !hasChecked) && showLoading && !authError) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center">
//         <Card className="w-full max-w-md">
//           <CardContent className="p-8 text-center">
//             <div className="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
//               <Shield className="w-8 h-8 text-pink-600" />
//             </div>
//             <div className="flex items-center justify-center space-x-2 mb-4">
//               <Loader2 className="w-5 h-5 animate-spin text-pink-600" />
//               <span className="text-gray-600">Verifying your access...</span>
//             </div>
//             <p className="text-sm text-gray-500">
//               Please wait while we confirm your authentication status.
//             </p>
//           </CardContent>
//         </Card>
//       </div>
//     )
//   }

//   // Show auth error if there's a non-rate-limit error
//   if (authError && !isRateLimited) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
//         <Card className="w-full max-w-md border-red-200 bg-red-50">
//           <CardContent className="p-8 text-center">
//             <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
//               <AlertTriangle className="w-8 h-8 text-red-600" />
//             </div>
//             <h3 className="text-lg font-semibold text-red-900 mb-2">
//               Authentication Error
//             </h3>
//             <p className="text-red-700 mb-4">{authError}</p>
//             <div className="space-y-2">
//               <Button 
//                 onClick={() => {
//                   setAuthError(null)
//                   setHasChecked(false)
//                 }}
//                 className="w-full"
//               >
//                 Try Again
//               </Button>
//               <Button 
//                 variant="outline" 
//                 onClick={() => router.push(redirectTo)}
//                 className="w-full"
//               >
//                 Go to Sign In
//               </Button>
//             </div>
//           </CardContent>
//         </Card>
//       </div>
//     )
//   }

//   // If user is authenticated or we allow unauthenticated access, render children
//   if (isAuthenticated === true || allowUnauthenticated) {
//     return children
//   }

//   // If we reach here and showLoading is false, just return null
//   if (!showLoading) {
//     return null
//   }

//   // Fallback - shouldn't normally reach here
//   return (
//     <div className="min-h-screen bg-gray-50 flex items-center justify-center">
//       <div className="text-center">
//         <p className="text-gray-600">Checking authentication...</p>
//       </div>
//     </div>
//   )
// }
