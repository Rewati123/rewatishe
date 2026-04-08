/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { Bell, Search, Filter } from "lucide-react"

// /**
//  * EmptyNotificationMessage Component
//  * Shows appropriate empty state based on current filters
//  */
// export function EmptyNotificationMessage({ selectedType = "all", searchQuery = "" }) {
//   // Different empty states based on context
//   const getEmptyState = () => {
//     if (searchQuery) {
//       return {
//         icon: Search,
//         title: "No notifications found",
//         message: `No notifications match "${searchQuery}". Try adjusting your search terms.`,
//         action: null,
//       }
//     }

//     if (selectedType === "unread") {
//       return {
//         icon: Bell,
//         title: "All caught up!",
//         message: "You have no unread notifications. Great job staying on top of things!",
//         action: null,
//       }
//     }

//     if (selectedType !== "all") {
//       const typeLabels = {
//         like: "likes",
//         comment: "comments",
//         message: "messages",
//         connection: "connections",
//         post_mention: "mentions",
//         comment_reply: "replies",
//       }

//       return {
//         icon: Filter,
//         title: `No ${typeLabels[selectedType] || selectedType} notifications`,
//         message: `You don't have any ${typeLabels[selectedType] || selectedType} notifications yet.`,
//         action: null,
//       }
//     }

//     // Default empty state
//     return {
//       icon: Bell,
//       title: "No notifications yet",
//       message: "When you get notifications about likes, comments, messages, and connections, they'll appear here.",
//       action: {
//         text: "Explore SHEconomy",
//         href: "/feed",
//       },
//     }
//   }

//   const emptyState = getEmptyState()
//   const IconComponent = emptyState.icon

//   return (
//     <div className="text-center py-12 px-6">
//       {/* Icon */}
//       <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
//         <IconComponent className="w-8 h-8 text-gray-400" />
//       </div>

//       {/* Title */}
//       <h3 className="text-lg font-medium text-gray-900 mb-2">{emptyState.title}</h3>

//       {/* Message */}
//       <p className="text-gray-600 mb-6 max-w-md mx-auto">{emptyState.message}</p>

//       {/* Action Button */}
//       {emptyState.action && (
//         <a
//           href={emptyState.action.href}
//           className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 font-medium"
//         >
//           {emptyState.action.text}
//         </a>
//       )}
//     </div>
//   )
// }

// export default EmptyNotificationMessage
