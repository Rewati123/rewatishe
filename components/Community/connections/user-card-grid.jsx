"use client"

import ConnectionCard from "./connection-card"

const SKELETON_COUNT = 6

/**
 * Grid layout for displaying user cards with consistent spacing
 */
export default function UserCardGrid({
  users = [],
  loading = false,
  emptyMessage = "No users found",
  onConnect,
  onFollow,
  onRemove,
  onClick,
  showCloseButton = false,
  skeletonCount = SKELETON_COUNT
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <ConnectionCard key={`skeleton-${i}`} user={null} loading />
        ))}
      </div>
    )
  }

  if (!users || users.length === 0) {
    return (
      <p className="text-center py-8 text-gray-500">
        {emptyMessage}
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
      {users.map((user) => (
        <ConnectionCard
          key={user.id}
          user={user}
          onConnect={onConnect}
          onFollow={onFollow}
          onRemove={onRemove}
          onClick={onClick ? () => onClick(user) : undefined}
          showCloseButton={showCloseButton}
        />
      ))}
    </div>
  )
}
