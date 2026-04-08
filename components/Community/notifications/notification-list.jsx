/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { useState, useEffect, useRef } from "react"
// import { NotificationItem } from "./notification-item"
// import { LoadingSpinner } from "@/components/ui/loading-spinner"
// import { groupNotificationsByDate } from "@/utils/notification-utils"

// /**
//  * NotificationList Component
//  * Displays a list of notifications grouped by date
//  */
// export function NotificationList({
//   notifications = [],
//   onNotificationClick,
//   onLoadMore,
//   hasMore = false,
//   loading = false,
//   isMobile = false,
// }) {
//   const [groupedNotifications, setGroupedNotifications] = useState({})
//   const loadMoreRef = useRef(null)

//   // Group notifications by date
//   useEffect(() => {
//     const grouped = groupNotificationsByDate(notifications)
//     setGroupedNotifications(grouped)
//   }, [notifications])

//   // Intersection observer for infinite scroll
//   useEffect(() => {
//     if (!hasMore || loading) return

//     const observer = new IntersectionObserver(
//       (entries) => {
//         if (entries[0].isIntersecting && onLoadMore) {
//           onLoadMore()
//         }
//       },
//       { threshold: 0.1 },
//     )

//     const currentRef = loadMoreRef.current
//     if (currentRef) {
//       observer.observe(currentRef)
//     }

//     return () => {
//       if (currentRef) {
//         observer.unobserve(currentRef)
//       }
//     }
//   }, [hasMore, loading, onLoadMore])

//   if (notifications.length === 0) {
//     return null
//   }

//   return (
//     <div className="divide-y divide-gray-100">
//       {Object.entries(groupedNotifications).map(([dateGroup, groupNotifications]) => (
//         <div key={dateGroup}>
//           {/* Date Group Header */}
//           <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
//             <h3 className="text-sm font-medium text-gray-900">{dateGroup}</h3>
//           </div>

//           {/* Notifications in Group */}
//           <div className="divide-y divide-gray-100">
//             {groupNotifications.map((notification) => (
//               <NotificationItem
//                 key={notification.id}
//                 notification={notification}
//                 onClick={() => onNotificationClick?.(notification)}
//                 isMobile={isMobile}
//               />
//             ))}
//           </div>
//         </div>
//       ))}

//       {/* Load More Trigger */}
//       {hasMore && (
//         <div ref={loadMoreRef} className="px-4 py-6 text-center">
//           {loading ? (
//             <LoadingSpinner size="small" text="Loading more..." />
//           ) : (
//             <button onClick={onLoadMore} className="text-blue-600 hover:text-blue-700 font-medium text-sm">
//               Load more notifications
//             </button>
//           )}
//         </div>
//       )}

//       {/* End of List Indicator */}
//       {!hasMore && notifications.length > 10 && (
//         <div className="px-4 py-6 text-center">
//           <p className="text-sm text-gray-500">You've reached the end of your notifications</p>
//         </div>
//       )}
//     </div>
//   )
// }

// export default NotificationList
