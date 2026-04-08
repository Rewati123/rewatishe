"use client"

// import { useEffect, useState, useCallback } from "react"
// import { useRouter, useSearchParams } from "next/navigation"
// import { useSearchStore } from "@/stores/search-store"
// import { useAuthStore } from "@/stores/auth-store"
// import { SearchInput } from "@/components/search/search-input"
// import { SearchTabs } from "@/components/search/search-tabs"
// import { SearchFilters } from "@/components/search/search-filters"
// import { SearchResults } from "@/components/search/search-results"
// import { SearchSuggestions } from "@/components/search/search-suggestions"
// import { LoadingSpinner } from "@/components/ui/loading-spinner"
// import { ErrorMessage } from "@/components/ui/error-message"
// import { debounce } from "@/utils/search-utils"
// import { Filter } from "lucide-react"
// import { Button } from "@/components/ui/button"

export default function SearchPage() {
  // const router = useRouter()
  // const searchParams = useSearchParams()
  // const { user, loading: authLoading } = useAuthStore()

  // const {
  //   searchQuery,
  //   searchType,
  //   filters,
  //   results,
  //   loading,
  //   error,
  //   showFilters,
  //   showSuggestions,
  //   setSearchQuery,
  //   setSearchType,
  //   toggleFilters,
  //   toggleSuggestions,
  //   search,
  //   clearError,
  //   initialize,
  // } = useSearchStore()

  // const [localQuery, setLocalQuery] = useState("")

  // // Debounced search function
  // const debouncedSearch = useCallback(
  //   debounce((query) => {
  //     if (query.trim()) {
  //       search()
  //     }
  //   }, 500),
  //   [search],
  // )

  // // Initialize search from URL params
  // useEffect(() => {
  //   const query = searchParams.get("q") || ""
  //   const type = searchParams.get("type") || "all"

  //   if (query) {
  //     setSearchQuery(query)
  //     setLocalQuery(query)
  //   }

  //   if (type !== searchType) {
  //     setSearchType(type)
  //   }

  //   initialize()
  // }, [searchParams, setSearchQuery, setSearchType, searchType, initialize])

  // // Redirect if not authenticated
  // useEffect(() => {
  //   if (!authLoading && !user) {
  //     router.push("/auth/signin")
  //   }
  // }, [user, authLoading, router])

  // // Perform search when query or type changes
  // useEffect(() => {
  //   if (searchQuery && user) {
  //     debouncedSearch(searchQuery)
  //   }
  // }, [searchQuery, searchType, debouncedSearch, user])

  // // Update URL when search changes
  // useEffect(() => {
  //   if (searchQuery || searchType !== "all") {
  //     const params = new URLSearchParams()
  //     if (searchQuery) params.set("q", searchQuery)
  //     if (searchType !== "all") params.set("type", searchType)

  //     const newUrl = `/search${params.toString() ? `?${params.toString()}` : ""}`
  //     window.history.replaceState({}, "", newUrl)
  //   }
  // }, [searchQuery, searchType])

  // const handleSearchSubmit = (query) => {
  //   setSearchQuery(query)
  //   setLocalQuery(query)
  //   toggleSuggestions(false)

  //   if (query.trim()) {
  //     search()
  //   }
  // }

  // const handleQueryChange = (query) => {
  //   setLocalQuery(query)
  //   setSearchQuery(query)

  //   if (query.trim().length >= 2) {
  //     toggleSuggestions(true)
  //   } else {
  //     toggleSuggestions(false)
  //   }
  // }

  // const handleTabChange = (type) => {
  //   setSearchType(type)
  //   if (searchQuery.trim()) {
  //     search()
  //   }
  // }

  // const handleClearSearch = () => {
  //   setLocalQuery("")
  //   setSearchQuery("")
  //   toggleSuggestions(false)
  // }

  // if (authLoading) {
  //   return (
  //     <div className="min-h-screen flex items-center justify-center">
  //       <LoadingSpinner size="lg" />
  //     </div>
  //   )
  // }

  // if (!user) {
  //   return null
  // }

  // return (
  //   <div className="min-h-screen bg-gray-50">
  //     {/* Mobile Header */}
  //     <div className="lg:hidden bg-white border-b border-gray-200 sticky top-0 z-40">
  //       <div className="px-4 py-3">
  //         <div className="flex items-center justify-between mb-3">
  //           <h1 className="text-xl font-semibold text-gray-900">Search</h1>
  //           <Button variant="ghost" size="sm" onClick={toggleFilters} className="p-2">
  //             <Filter className="w-4 h-4" />
  //           </Button>
  //         </div>

  //         {/* Mobile Search Input */}
  //         <div className="relative">
  //           <SearchInput
  //             value={localQuery}
  //             onChange={handleQueryChange}
  //             onSubmit={handleSearchSubmit}
  //             onClear={handleClearSearch}
  //             placeholder="Search people, jobs, companies..."
  //             className="w-full"
  //           />

  //           {/* Mobile Search Suggestions */}
  //           {showSuggestions && (
  //             <div className="absolute top-full left-0 right-0 z-50 mt-1">
  //               <SearchSuggestions
  //                 query={localQuery}
  //                 onSelect={handleSearchSubmit}
  //                 onClose={() => toggleSuggestions(false)}
  //               />
  //             </div>
  //           )}
  //         </div>
  //       </div>

  //       {/* Mobile Search Tabs */}
  //       <div className="px-4 pb-3">
  //         <SearchTabs selectedTab={searchType} onTabChange={handleTabChange} results={results} />
  //       </div>

  //       {/* Mobile Filters */}
  //       {showFilters && (
  //         <div className="border-t border-gray-200 bg-white">
  //           <SearchFilters onClose={() => toggleFilters()} isMobile={true} />
  //         </div>
  //       )}
  //     </div>

  //     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
  //       {/* Desktop Header */}
  //       <div className="hidden lg:block mb-6">
  //         <h1 className="text-2xl font-bold text-gray-900 mb-4">Search</h1>

  //         {/* Desktop Search Input */}
  //         <div className="relative max-w-2xl">
  //           <SearchInput
  //             value={localQuery}
  //             onChange={handleQueryChange}
  //             onSubmit={handleSearchSubmit}
  //             onClear={handleClearSearch}
  //             placeholder="Search people, jobs, companies..."
  //             size="lg"
  //           />

  //           {/* Desktop Search Suggestions */}
  //           {showSuggestions && (
  //             <div className="absolute top-full left-0 right-0 z-50 mt-1">
  //               <SearchSuggestions
  //                 query={localQuery}
  //                 onSelect={handleSearchSubmit}
  //                 onClose={() => toggleSuggestions(false)}
  //               />
  //             </div>
  //           )}
  //         </div>
  //       </div>

  //       <div className="lg:grid lg:grid-cols-4 lg:gap-6">
  //         {/* Desktop Filters Sidebar */}
  //         <div className="hidden lg:block lg:col-span-1">
  //           <div className="bg-white rounded-lg shadow-sm border border-gray-200 sticky top-6">
  //             <SearchFilters />
  //           </div>
  //         </div>

  //         {/* Main Content */}
  //         <div className="lg:col-span-3">
  //           {/* Desktop Search Tabs */}
  //           <div className="hidden lg:block mb-6">
  //             <SearchTabs selectedTab={searchType} onTabChange={handleTabChange} results={results} />
  //           </div>

  //           {/* Error Message */}
  //           {error && (
  //             <div className="mb-6">
  //               <ErrorMessage
  //                 message={error}
  //                 onRetry={() => {
  //                   clearError()
  //                   if (searchQuery.trim()) {
  //                     search()
  //                   }
  //                 }}
  //               />
  //             </div>
  //           )}

  //           {/* Search Results */}
  //           <SearchResults />
  //         </div>
  //       </div>
  //     </div>
  //   </div>
  // )
}
