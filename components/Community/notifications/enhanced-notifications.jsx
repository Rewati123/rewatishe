/*
* @deprecated This component is deprecated and will be removed in future releases.
* use this insted components/notification-sidebar.js
*/

// "use client"

// import { useState } from "react"
// import { 
//   Bell, 
//   Heart, 
//   MessageCircle, 
//   Users, 
//   Briefcase, 
//   Award, 
//   TrendingUp,
//   Settings,
//   Filter,
//   Check,
//   CheckCheck,
//   X,
//   Star,
//   UserPlus,
//   Share2,
//   Calendar,
//   Building2
// } from "lucide-react"
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
// import { Button } from "@/components/ui/button"
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
// import { Badge } from "@/components/ui/badge"
// import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
// import { Switch } from "@/components/ui/switch"
// import { Label } from "@/components/ui/label"
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuTrigger,
// } from "@/components/ui/dropdown-menu"
// import { cn } from "@/lib/utils"

// const notificationTypes = {
//   like: { icon: Heart, color: "text-red-500", bg: "bg-red-50" },
//   comment: { icon: MessageCircle, color: "text-blue-500", bg: "bg-blue-50" },
//   connection: { icon: Users, color: "text-green-500", bg: "bg-green-50" },
//   job: { icon: Briefcase, color: "text-purple-500", bg: "bg-purple-50" },
//   achievement: { icon: Award, color: "text-yellow-500", bg: "bg-yellow-50" },
//   share: { icon: Share2, color: "text-pink-500", bg: "bg-pink-50" },
//   event: { icon: Calendar, color: "text-indigo-500", bg: "bg-indigo-50" },
//   company: { icon: Building2, color: "text-gray-500", bg: "bg-gray-50" }
// }

// const sampleNotifications = [
//   {
//     id: 1,
//     type: "like",
//     actor: {
//       name: "Sarah Johnson",
//       avatar: "/placeholder.svg",
//       title: "Senior Product Manager"
//     },
//     action: "liked your post",
//     target: "Building Better User Experiences",
//     timestamp: new Date(Date.now() - 5 * 60 * 1000),
//     isRead: false,
//     priority: "normal"
//   },
//   {
//     id: 2,
//     type: "connection",
//     actor: {
//       name: "Michael Chen",
//       avatar: "/placeholder.svg",
//       title: "Full Stack Developer"
//     },
//     action: "wants to connect",
//     target: null,
//     timestamp: new Date(Date.now() - 15 * 60 * 1000),
//     isRead: false,
//     priority: "high",
//     actionable: true
//   },
//   {
//     id: 3,
//     type: "comment",
//     actor: {
//       name: "Emily Rodriguez",
//       avatar: "/placeholder.svg",
//       title: "Marketing Director"
//     },
//     action: "commented on your post",
//     target: "Product Management Best Practices",
//     timestamp: new Date(Date.now() - 30 * 60 * 1000),
//     isRead: true,
//     priority: "normal",
//     content: "Great insights! This really helped me understand the user research process better."
//   },
//   {
//     id: 4,
//     type: "job",
//     actor: {
//       name: "TechCorp Inc.",
//       avatar: "/placeholder.svg",
//       title: "Company"
//     },
//     action: "posted a new job",
//     target: "Senior Product Manager - Remote",
//     timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
//     isRead: true,
//     priority: "normal",
//     actionable: true
//   },
//   {
//     id: 5,
//     type: "achievement",
//     actor: {
//       name: "SHEconomy Learning",
//       avatar: "/placeholder.svg",
//       title: "Platform"
//     },
//     action: "congratulated you on completing",
//     target: "Advanced Product Strategy Course",
//     timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
//     isRead: true,
//     priority: "low"
//   },
//   {
//     id: 6,
//     type: "share",
//     actor: {
//       name: "Alex Thompson",
//       avatar: "/placeholder.svg",
//       title: "UX Designer"
//     },
//     action: "shared your post",
//     target: "Design System Guidelines",
//     timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
//     isRead: true,
//     priority: "normal"
//   },
//   {
//     id: 7,
//     type: "event",
//     actor: {
//       name: "Product Management Community",
//       avatar: "/placeholder.svg",
//       title: "Group"
//     },
//     action: "invited you to",
//     target: "Virtual PM Summit 2024",
//     timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
//     isRead: true,
//     priority: "normal",
//     actionable: true
//   }
// ]

// const notificationSettings = {
//   email: {
//     connections: true,
//     messages: true,
//     posts: false,
//     jobs: true,
//     events: false
//   },
//   push: {
//     connections: true,
//     messages: true,
//     posts: true,
//     jobs: false,
//     events: true
//   },
//   inApp: {
//     connections: true,
//     messages: true,
//     posts: true,
//     jobs: true,
//     events: true
//   }
// }

// export default function EnhancedNotifications() {
//   const [notifications, setNotifications] = useState(sampleNotifications)
//   const [activeTab, setActiveTab] = useState("all")
//   const [settings, setSettings] = useState(notificationSettings)
//   const [showSettings, setShowSettings] = useState(false)

//   const unreadCount = notifications.filter(n => !n.isRead).length

//   const markAsRead = (id) => {
//     setNotifications(prev =>
//       prev.map(notification =>
//         notification.id === id
//           ? { ...notification, isRead: true }
//           : notification
//       )
//     )
//   }

//   const markAllAsRead = () => {
//     setNotifications(prev =>
//       prev.map(notification => ({ ...notification, isRead: true }))
//     )
//   }

//   const deleteNotification = (id) => {
//     setNotifications(prev => prev.filter(n => n.id !== id))
//   }

//   const handleConnectionRequest = (id, action) => {
//     // Handle accept/decline connection request
//     if (action === "accept") {
//       markAsRead(id)
//       // Add to connections logic here
//     } else {
//       deleteNotification(id)
//     }
//   }

//   const formatTime = (timestamp) => {
//     const now = new Date()
//     const diff = Math.floor((now - timestamp) / (1000 * 60))
    
//     if (diff < 1) return "Just now"
//     if (diff < 60) return `${diff}m ago`
//     if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
//     return timestamp.toLocaleDateString()
//   }

//   const getFilteredNotifications = () => {
//     switch (activeTab) {
//       case "unread":
//         return notifications.filter(n => !n.isRead)
//       case "connections":
//         return notifications.filter(n => n.type === "connection")
//       case "posts":
//         return notifications.filter(n => ["like", "comment", "share"].includes(n.type))
//       case "jobs":
//         return notifications.filter(n => n.type === "job")
//       default:
//         return notifications
//     }
//   }

//   const NotificationItem = ({ notification }) => {
//     const typeConfig = notificationTypes[notification.type]
//     const Icon = typeConfig.icon

//     return (
//       <Card className={cn(
//         "mb-3 transition-all duration-200 hover:shadow-md",
//         !notification.isRead && "border-l-4 border-l-pink-500 bg-pink-50/30"
//       )}>
//         <CardContent className="p-4">
//           <div className="flex items-start space-x-3">
//             {/* Notification Icon */}
//             <div className={cn("w-10 h-10 rounded-full flex items-center justify-center", typeConfig.bg)}>
//               <Icon className={cn("w-5 h-5", typeConfig.color)} />
//             </div>

//             {/* Actor Avatar */}
//             <Avatar className="w-10 h-10">
//               <AvatarImage src={notification.actor.avatar} />
//               <AvatarFallback>
//                 {notification.actor.name.split(' ').map(n => n[0]).join('')}
//               </AvatarFallback>
//             </Avatar>

//             {/* Content */}
//             <div className="flex-1 min-w-0">
//               <div className="flex items-start justify-between">
//                 <div className="flex-1">
//                   <p className="text-sm text-gray-900">
//                     <span className="font-semibold">{notification.actor.name}</span>
//                     {" "}
//                     <span className="text-gray-700">{notification.action}</span>
//                     {notification.target && (
//                       <>
//                         {" "}
//                         <span className="font-medium text-gray-900">"{notification.target}"</span>
//                       </>
//                     )}
//                   </p>
                  
//                   <p className="text-xs text-gray-500 mt-1">
//                     {notification.actor.title} • {formatTime(notification.timestamp)}
//                   </p>

//                   {notification.content && (
//                     <p className="text-sm text-gray-700 mt-2 p-2 bg-gray-50 rounded italic">
//                       "{notification.content}"
//                     </p>
//                   )}

//                   {/* Actionable notifications */}
//                   {notification.actionable && notification.type === "connection" && (
//                     <div className="flex space-x-2 mt-3">
//                       <Button
//                         size="sm"
//                         onClick={() => handleConnectionRequest(notification.id, "accept")}
//                         className="bg-pink-600 hover:bg-pink-700 text-white"
//                       >
//                         Accept
//                       </Button>
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={() => handleConnectionRequest(notification.id, "decline")}
//                       >
//                         Decline
//                       </Button>
//                     </div>
//                   )}

//                   {notification.actionable && notification.type === "job" && (
//                     <div className="flex space-x-2 mt-3">
//                       <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
//                         View Job
//                       </Button>
//                       <Button size="sm" variant="outline">
//                         Save for Later
//                       </Button>
//                     </div>
//                   )}

//                   {notification.actionable && notification.type === "event" && (
//                     <div className="flex space-x-2 mt-3">
//                       <Button size="sm" className="bg-pink-600 hover:bg-pink-700 text-white">
//                         RSVP
//                       </Button>
//                       <Button size="sm" variant="outline">
//                         Maybe
//                       </Button>
//                     </div>
//                   )}
//                 </div>

//                 {/* Priority & Actions */}
//                 <div className="flex items-center space-x-2 ml-4">
//                   {notification.priority === "high" && (
//                     <Badge className="bg-red-100 text-red-700">High Priority</Badge>
//                   )}
                  
//                   <DropdownMenu>
//                     <DropdownMenuTrigger asChild>
//                       <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
//                         <span className="sr-only">Open menu</span>
//                         <X className="h-4 w-4" />
//                       </Button>
//                     </DropdownMenuTrigger>
//                     <DropdownMenuContent align="end">
//                       {!notification.isRead && (
//                         <DropdownMenuItem onClick={() => markAsRead(notification.id)}>
//                           <Check className="w-4 h-4 mr-2" />
//                           Mark as read
//                         </DropdownMenuItem>
//                       )}
//                       <DropdownMenuItem>
//                         <Star className="w-4 h-4 mr-2" />
//                         Save notification
//                       </DropdownMenuItem>
//                       <DropdownMenuItem
//                         onClick={() => deleteNotification(notification.id)}
//                         className="text-red-600"
//                       >
//                         <X className="w-4 h-4 mr-2" />
//                         Delete
//                       </DropdownMenuItem>
//                     </DropdownMenuContent>
//                   </DropdownMenu>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </CardContent>
//       </Card>
//     )
//   }

//   const SettingsPanel = () => (
//     <Card>
//       <CardHeader>
//         <CardTitle className="flex items-center">
//           <Settings className="w-5 h-5 mr-2" />
//           Notification Settings
//         </CardTitle>
//       </CardHeader>
//       <CardContent className="space-y-6">
//         {Object.entries(settings).map(([method, methodSettings]) => (
//           <div key={method}>
//             <h4 className="font-medium text-gray-900 mb-3 capitalize">
//               {method} Notifications
//             </h4>
//             <div className="space-y-3">
//               {Object.entries(methodSettings).map(([type, enabled]) => (
//                 <div key={type} className="flex items-center justify-between">
//                   <Label htmlFor={`${method}-${type}`} className="text-sm capitalize">
//                     {type}
//                   </Label>
//                   <Switch
//                     id={`${method}-${type}`}
//                     checked={enabled}
//                     onCheckedChange={(checked) =>
//                       setSettings(prev => ({
//                         ...prev,
//                         [method]: { ...prev[method], [type]: checked }
//                       }))
//                     }
//                   />
//                 </div>
//               ))}
//             </div>
//           </div>
//         ))}
//       </CardContent>
//     </Card>
//   )

//   return (
//     <div className="max-w-4xl mx-auto space-y-6">
//       {/* Header */}
//       <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
//         <div>
//           <h1 className="text-3xl font-bold text-gray-900 flex items-center">
//             <Bell className="w-8 h-8 mr-3 text-pink-600" />
//             Notifications
//             {unreadCount > 0 && (
//               <Badge className="ml-3 bg-pink-600 text-white">
//                 {unreadCount} new
//               </Badge>
//             )}
//           </h1>
//           <p className="text-gray-600 mt-1">Stay updated with your professional network</p>
//         </div>

//         <div className="flex items-center space-x-3">
//           <Button
//             variant="outline"
//             onClick={() => setShowSettings(!showSettings)}
//             className="flex items-center"
//           >
//             <Settings className="w-4 h-4 mr-2" />
//             Settings
//           </Button>
//           {unreadCount > 0 && (
//             <Button
//               onClick={markAllAsRead}
//               className="bg-pink-600 hover:bg-pink-700 text-white"
//             >
//               <CheckCheck className="w-4 h-4 mr-2" />
//               Mark all read
//             </Button>
//           )}
//         </div>
//       </div>

//       <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
//         {/* Main Content */}
//         <div className="lg:col-span-2">
//           {/* Tabs */}
//           <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
//             <TabsList className="grid w-full grid-cols-5">
//               <TabsTrigger value="all">All</TabsTrigger>
//               <TabsTrigger value="unread">
//                 Unread
//                 {unreadCount > 0 && (
//                   <Badge className="ml-1 bg-pink-600 text-white text-xs">
//                     {unreadCount}
//                   </Badge>
//                 )}
//               </TabsTrigger>
//               <TabsTrigger value="connections">Connections</TabsTrigger>
//               <TabsTrigger value="posts">Posts</TabsTrigger>
//               <TabsTrigger value="jobs">Jobs</TabsTrigger>
//             </TabsList>

//             <TabsContent value={activeTab} className="mt-6">
//               <div className="space-y-3">
//                 {getFilteredNotifications().length > 0 ? (
//                   getFilteredNotifications().map((notification) => (
//                     <NotificationItem key={notification.id} notification={notification} />
//                   ))
//                 ) : (
//                   <Card>
//                     <CardContent className="p-8 text-center">
//                       <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
//                       <h3 className="text-lg font-medium text-gray-900 mb-2">
//                         No notifications
//                       </h3>
//                       <p className="text-gray-600">
//                         You're all caught up! Check back later for new updates.
//                       </p>
//                     </CardContent>
//                   </Card>
//                 )}
//               </div>
//             </TabsContent>
//           </Tabs>
//         </div>

//         {/* Sidebar */}
//         <div className="space-y-6">
//           {/* Quick Stats */}
//           <Card>
//             <CardHeader>
//               <CardTitle className="text-lg">Activity Summary</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-4">
//               <div className="flex justify-between items-center">
//                 <span className="text-sm text-gray-600">Total notifications</span>
//                 <span className="font-semibold text-gray-900">{notifications.length}</span>
//               </div>
//               <div className="flex justify-between items-center">
//                 <span className="text-sm text-gray-600">Unread</span>
//                 <span className="font-semibold text-pink-600">{unreadCount}</span>
//               </div>
//               <div className="flex justify-between items-center">
//                 <span className="text-sm text-gray-600">Connection requests</span>
//                 <span className="font-semibold text-green-600">
//                   {notifications.filter(n => n.type === "connection" && !n.isRead).length}
//                 </span>
//               </div>
//               <div className="flex justify-between items-center">
//                 <span className="text-sm text-gray-600">Job alerts</span>
//                 <span className="font-semibold text-purple-600">
//                   {notifications.filter(n => n.type === "job").length}
//                 </span>
//               </div>
//             </CardContent>
//           </Card>

//           {/* Settings Panel */}
//           {showSettings && <SettingsPanel />}

//           {/* Quick Actions */}
//           <Card>
//             <CardHeader>
//               <CardTitle className="text-lg">Quick Actions</CardTitle>
//             </CardHeader>
//             <CardContent className="space-y-3">
//               <Button variant="outline" size="sm" className="w-full justify-start">
//                 <UserPlus className="w-4 h-4 mr-2" />
//                 Find People to Follow
//               </Button>
//               <Button variant="outline" size="sm" className="w-full justify-start">
//                 <Briefcase className="w-4 h-4 mr-2" />
//                 Browse Jobs
//               </Button>
//               <Button variant="outline" size="sm" className="w-full justify-start">
//                 <TrendingUp className="w-4 h-4 mr-2" />
//                 View Analytics
//               </Button>
//             </CardContent>
//           </Card>
//         </div>
//       </div>
//     </div>
//   )
// }
