"use client"

import UserCardGrid from "../user-card-grid"

/**
 * Tab content for following list
 * Shows users the current user is following
 */
export default function FollowingTab({
  following = [],
  loading = false,
  onFollow,
  onClick
}) {
  return (
    <UserCardGrid
      users={following}
      loading={loading}
      emptyMessage="You're not following anyone yet"
      onFollow={onFollow}
      onClick={onClick}
    />
  )
}
