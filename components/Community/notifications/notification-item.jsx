/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { useState } from "react"
// import { MoreHorizontal, X } from "lucide-react"
// import {
//   formatNotificationMessage,
//   formatNotificationTime,
//   getNotificationTypeConfig,
//   getNotificationActionText,
// } from "@/utils/notification-utils"
// import { useNotificationStore } from "@/stores/notification-store"
// import { useAuthStore } from "@/stores/authStore"

// /**
//  * NotificationItem Component
//  * Individual notification row with LinkedIn-style design
//  */
// export function NotificationItem({ notification, onClick, isMobile = false }) {
//   const { user } = useAuthStore()
//   const { deleteNotification } = useNotificationStore()
//   const [showMenu, setShowMenu] = useState(false)
//   const [isDeleting, setIsDeleting] = useState(false)

//   if (!notification) return null

//   const typeConfig = getNotificationTypeConfig(notification.type)
//   const message = formatNotificationMessage(notification)
//   const timeAgo = formatNotificationTime(notification.created_at)
//   const actionText = getNotificationActionText(notification)

//   // Handle delete notification
//   const handleDelete = async (e) => {
//     e.stopPropagation()

//     if (isDeleting) return

//     setIsDeleting(true)
//     try {
//       await deleteNotification(notification.id, user?.id)
//     } catch (error) {
//       console.error("Error deleting notification:", error)
//     } finally {
//       setIsDeleting(false)
//       setShowMenu(false)
//     }
//   }

//   // Handle menu toggle
//   const handleMenuToggle = (e) => {
//     e.stopPropagation()
//     setShowMenu(!showMenu)
//   }

//   return (
//     <div
//       className={`
//         relative group cursor-pointer transition-colors duration-200
//         ${notification.read ? "bg-white hover:bg-gray-50" : "bg-blue-50 hover:bg-blue-100"}
//         ${isMobile ? "px-4 py-4" : "px-6 py-4"}
//       `}
//       onClick={onClick}
//     >
//       <div className="flex items-start space-x-3">
//         {/* Notification Icon */}
//         <div
//           className={`
//           flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg
//           ${typeConfig.bgColor} ${typeConfig.color}
//         `}
//         >
//           {typeConfig.icon}
//         </div>

//         {/* User Avatar */}
//         {notification.sender_avatar && (
//           <div className="flex-shrink-0">
//             <img
//               src={notification.sender_avatar || "/placeholder.svg"}
//               alt={notification.sender_name || "User"}
//               className="w-10 h-10 rounded-full object-cover border-2 border-white shadow-sm"
//               onError={(e) => {
//                 e.target.src = "/placeholder.svg?height=40&width=40&text=User"
//               }}
//             />
//           </div>
//         )}

//         {/* Notification Content */}
//         <div className="flex-1 min-w-0">
//           {/* Message */}
//           <div
//             className={`
//             text-sm leading-5
//             ${notification.read ? "text-gray-900" : "text-gray-900 font-medium"}
//           `}
//           >
//             {message}
//           </div>

//           {/* Post Preview (for post-related notifications) */}
//           {notification.post_preview && (
//             <div className="mt-1 text-sm text-gray-600 line-clamp-2">"{notification.post_preview}"</div>
//           )}

//           {/* Time and Action */}
//           <div className="mt-2 flex items-center justify-between">
//             <span className="text-xs text-gray-500">{timeAgo}</span>

//             {actionText && <span className="text-xs text-blue-600 font-medium">{actionText}</span>}
//           </div>
//         </div>

//         {/* Unread Indicator */}
//         {!notification.read && (
//           <div className="flex-shrink-0">
//             <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
//           </div>
//         )}

//         {/* Menu Button */}
//         <div className="flex-shrink-0 relative">
//           <button
//             onClick={handleMenuToggle}
//             className={`
//               p-1 rounded-full transition-colors duration-200
//               ${showMenu ? "bg-gray-200 text-gray-700" : "text-gray-400 hover:text-gray-600 hover:bg-gray-100"}
//               ${isMobile ? "opacity-100" : "opacity-0 group-hover:opacity-100"}
//             `}
//           >
//             <MoreHorizontal className="w-4 h-4" />
//           </button>

//           {/* Dropdown Menu */}
//           {showMenu && (
//             <>
//               {/* Backdrop */}
//               <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />

//               {/* Menu */}
//               <div className="absolute right-0 top-8 z-20 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
//                 <button
//                   onClick={handleDelete}
//                   disabled={isDeleting}
//                   className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
//                 >
//                   <X className="w-4 h-4" />
//                   <span>{isDeleting ? "Deleting..." : "Delete notification"}</span>
//                 </button>
//               </div>
//             </>
//           )}
//         </div>
//       </div>

//       {/* Loading Overlay */}
//       {isDeleting && (
//         <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center">
//           <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
//         </div>
//       )}
//     </div>
//   )
// }

// export default NotificationItem
