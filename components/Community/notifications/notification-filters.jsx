/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { useState, useEffect } from "react"
// import { Search, X } from "lucide-react"
// import { NOTIFICATION_TYPES } from "@/utils/notification-utils"

// /**
//  * NotificationFilters Component
//  * Search and filter controls for notifications
//  */
// export function NotificationFilters({
//   selectedType = "all",
//   searchQuery = "",
//   onFilterChange,
//   onSearch,
//   isMobile = false,
// }) {
//   const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery)
//   const [searchTimeout, setSearchTimeout] = useState(null)

//   // Debounced search
//   useEffect(() => {
//     if (searchTimeout) {
//       clearTimeout(searchTimeout)
//     }

//     const timeout = setTimeout(() => {
//       if (onSearch) {
//         onSearch(localSearchQuery)
//       }
//     }, 300)

//     setSearchTimeout(timeout)

//     return () => {
//       if (timeout) {
//         clearTimeout(timeout)
//       }
//     }
//   }, [localSearchQuery, onSearch])

//   // Clear search
//   const handleClearSearch = () => {
//     setLocalSearchQuery("")
//     if (onSearch) {
//       onSearch("")
//     }
//   }

//   // Filter options
//   const filterOptions = [
//     { value: "all", label: "All", count: null },
//     { value: "unread", label: "Unread", count: null },
//     ...Object.entries(NOTIFICATION_TYPES).map(([key, config]) => ({
//       value: key,
//       label: config.title,
//       icon: config.icon,
//       count: null,
//     })),
//   ]

//   return (
//     <div className={`space-y-4 ${isMobile ? "pb-4 border-b border-gray-200" : ""}`}>
//       {/* Search Bar */}
//       <div className="relative">
//         <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
//           <Search className="h-5 w-5 text-gray-400" />
//         </div>
//         <input
//           type="text"
//           placeholder="Search notifications..."
//           value={localSearchQuery}
//           onChange={(e) => setLocalSearchQuery(e.target.value)}
//           className="block w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
//         />
//         {localSearchQuery && (
//           <button onClick={handleClearSearch} className="absolute inset-y-0 right-0 pr-3 flex items-center">
//             <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
//           </button>
//         )}
//       </div>

//       {/* Filter Tabs */}
//       <div
//         className={`
//         flex space-x-1 overflow-x-auto
//         ${isMobile ? "pb-2" : ""}
//       `}
//       >
//         {filterOptions.map((option) => (
//           <button
//             key={option.value}
//             onClick={() => onFilterChange?.(option.value)}
//             className={`
//               flex items-center space-x-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors duration-200
//               ${
//                 selectedType === option.value
//                   ? "bg-blue-100 text-blue-700 border border-blue-200"
//                   : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
//               }
//             `}
//           >
//             {option.icon && <span className="text-base">{option.icon}</span>}
//             <span>{option.label}</span>
//             {option.count !== null && option.count > 0 && (
//               <span
//                 className={`
//                 text-xs px-1.5 py-0.5 rounded-full
//                 ${selectedType === option.value ? "bg-blue-200 text-blue-800" : "bg-gray-200 text-gray-600"}
//               `}
//               >
//                 {option.count}
//               </span>
//             )}
//           </button>
//         ))}
//       </div>

//       {/* Active Filters Display */}
//       {(selectedType !== "all" || searchQuery) && (
//         <div className="flex items-center space-x-2 text-sm text-gray-600">
//           <span>Active filters:</span>

//           {selectedType !== "all" && (
//             <span className="inline-flex items-center px-2 py-1 rounded-full bg-blue-100 text-blue-800">
//               {filterOptions.find((opt) => opt.value === selectedType)?.label}
//               <button onClick={() => onFilterChange?.("all")} className="ml-1 hover:text-blue-600">
//                 <X className="w-3 h-3" />
//               </button>
//             </span>
//           )}

//           {searchQuery && (
//             <span className="inline-flex items-center px-2 py-1 rounded-full bg-gray-100 text-gray-800">
//               "{searchQuery}"
//               <button onClick={handleClearSearch} className="ml-1 hover:text-gray-600">
//                 <X className="w-3 h-3" />
//               </button>
//             </span>
//           )}
//         </div>
//       )}
//     </div>
//   )
// }

// export default NotificationFilters
