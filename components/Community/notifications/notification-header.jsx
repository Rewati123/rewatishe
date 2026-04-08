/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { RefreshCw, CheckCheck, Filter, Wifi, WifiOff } from "lucide-react"

// /**
//  * NotificationHeader Component
//  * Header with title, actions, and real-time status
//  */
// export function NotificationHeader({
//   unreadCount = 0,
//   onMarkAllAsRead,
//   onRefresh,
//   isRealTimeConnected = false,
//   isMobile = false,
//   onToggleFilters,
//   showFilters = false,
// }) {
//   return (
//     <div
//       className={`
//       flex items-center justify-between
//       ${isMobile ? "px-4 py-3" : "mb-6"}
//     `}
//     >
//       {/* Title and Count */}
//       <div className="flex items-center space-x-3">
//         <h1 className={`font-bold text-gray-900 ${isMobile ? "text-lg" : "text-2xl"}`}>Notifications</h1>

//         {unreadCount > 0 && (
//           <span className="bg-blue-600 text-white text-xs font-medium px-2 py-1 rounded-full">
//             {unreadCount > 99 ? "99+" : unreadCount}
//           </span>
//         )}

//         {/* Real-time Status */}
//         <div className="flex items-center space-x-1">
//           {isRealTimeConnected ? (
//             <Wifi className="w-4 h-4 text-green-500" title="Real-time connected" />
//           ) : (
//             <WifiOff className="w-4 h-4 text-red-500" title="Reconnecting..." />
//           )}
//         </div>
//       </div>

//       {/* Actions */}
//       <div className="flex items-center space-x-2">
//         {/* Mobile Filter Toggle */}
//         {isMobile && (
//           <button
//             onClick={onToggleFilters}
//             className={`
//               p-2 rounded-lg transition-colors duration-200
//               ${showFilters ? "bg-blue-100 text-blue-600" : "text-gray-600 hover:bg-gray-100"}
//             `}
//             title="Toggle filters"
//           >
//             <Filter className="w-5 h-5" />
//           </button>
//         )}

//         {/* Refresh Button */}
//         <button
//           onClick={onRefresh}
//           className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200"
//           title="Refresh notifications"
//         >
//           <RefreshCw className="w-5 h-5" />
//         </button>

//         {/* Mark All as Read */}
//         {unreadCount > 0 && (
//           <button
//             onClick={onMarkAllAsRead}
//             className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 text-sm font-medium"
//           >
//             <CheckCheck className="w-4 h-4" />
//             <span className={isMobile ? "hidden" : "block"}>Mark all read</span>
//           </button>
//         )}
//       </div>
//     </div>
//   )
// }

// export default NotificationHeader
