/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { Bell } from "lucide-react"
// import { useNotificationStore } from "@/stores/notification-store"

// /**
//  * NotificationBadge Component
//  * Shows notification count in header/navigation
//  */
// export function NotificationBadge({ className = "", showCount = true, onClick }) {
//   const { unreadCount } = useNotificationStore()

//   return (
//     <button
//       onClick={onClick}
//       className={`
//         relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors duration-200
//         ${className}
//       `}
//       title={`${unreadCount} unread notifications`}
//     >
//       <Bell className="w-6 h-6" />

//       {/* Badge */}
//       {showCount && unreadCount > 0 && (
//         <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
//           {unreadCount > 99 ? "99+" : unreadCount}
//         </span>
//       )}
//     </button>
//   )
// }

// export default NotificationBadge
